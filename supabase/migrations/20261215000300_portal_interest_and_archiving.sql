-- Reversible retirement of prototype data; no historical or financial rows are deleted.
begin;
alter table public.courses add column archived_at timestamptz;
alter table public.course_editions add column archived_at timestamptz, add column portal_interest_enabled boolean not null default false;
alter table public.interests add column archived_at timestamptz;
alter table public.people add column archived_at timestamptz;
create or replace function public.icic_interest_is_pending(i public.interests) returns boolean
language sql stable security definer set search_path = '' as $$
  select i.archived_at is null and i.type='individual' and i.status in ('registrado','espera_oferta','oferta_enviada','inscripcion_pendiente')
    and not exists(select 1 from public.enrollments e join public.course_editions ed on ed.id=e.edition_id
      where e.person_id=i.person_id and ed.course_id=i.course_id and i.period_month is not null
        and ed.period_month=i.period_month and e.status in ('preinscrita','confirmada'));
$$;
create or replace function public.icic_capture_interest(p_request_id uuid, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_person uuid;
  v_course uuid;
  v_interest uuid;
  v_topic text := nullif(btrim(p_payload->>'requested_topic'), '');
  v_email text := nullif(lower(btrim(p_payload->>'email')), '');
  v_phone text := nullif(btrim(p_payload->>'phone_e164'), '');
  v_source text := p_payload->>'source';
  v_reused boolean := false;
  v_previous public.interest_capture_requests%rowtype;
  v_contact text;
  v_period date:=public.icic_parse_period(p_payload->>'period_month');
begin
  if p_request_id is null or p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'ICIC_INVALID_INPUT';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('capture:' || p_request_id::text, 0));
  select * into v_previous from public.interest_capture_requests where request_id=p_request_id;
  if found then
    if v_previous.payload <> p_payload then raise exception 'ICIC_REQUEST_CHANGED'; end if;
    return jsonb_build_object('interest_id', v_previous.interest_id, 'reused', v_previous.reused);
  end if;
  v_person := nullif(p_payload->>'person_id','')::uuid;
  v_course := nullif(p_payload->>'course_id','')::uuid;
  if v_source is null or v_source not in ('portal','whatsapp','telefono','presencial','otro')
     or (v_course is null and (v_topic is null or length(v_topic)<3))
     or length(v_topic)>180 or length(p_payload->>'notes')>2000
     or length(p_payload->>'preferred_schedule')>300
     or length(p_payload->>'preferred_level')>100 then
    raise exception 'ICIC_INVALID_INPUT';
  end if;
  if v_course is not null and not exists(select 1 from public.courses where archived_at is null and id=v_course) then
    raise exception 'ICIC_COURSE_NOT_FOUND';
  end if;
  if v_person is null then
    if coalesce(length(btrim(p_payload->>'full_name')),0) not between 3 and 160
       or (v_email is null and v_phone is null)
       or length(v_email)>254 or (v_email is not null and v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
       or (v_phone is not null and v_phone !~ '^\+[1-9][0-9]{7,14}$')
       or length(p_payload->>'profession')>160
       or coalesce(p_payload->>'employment','') not in ('','independiente','empleado','otro') then
      raise exception 'ICIC_INVALID_INPUT';
    end if;
    -- Orden estable de locks: dos altas simultáneas con el mismo contacto se revisan.
    for v_contact in select x from unnest(array[v_email,v_phone]) x where x is not null order by x loop
      perform pg_advisory_xact_lock(hashtextextended('contact:' || v_contact, 0));
    end loop;
    if coalesce(p_payload->>'allow_shared_contact','false') <> 'true' and exists(
      select 1 from public.people where archived_at is null and ((v_email is not null and lower(email)=v_email)
        or (v_phone is not null and phone_e164=v_phone))
    ) then raise exception 'ICIC_CONTACT_REVIEW_REQUIRED'; end if;
    insert into public.people(full_name,email,phone_e164,profession,employment)
    values(btrim(p_payload->>'full_name'),v_email,v_phone,
      nullif(btrim(p_payload->>'profession'),''),nullif(p_payload->>'employment','')) returning id into v_person;
  elsif not exists(select 1 from public.people where archived_at is null and id=v_person) then
    raise exception 'ICIC_PERSON_NOT_FOUND';
  end if;
  -- Serializa consultas y vinculaciones de una misma persona.
  perform pg_advisory_xact_lock(hashtextextended('person:' || v_person::text, 0));
  -- Una consulta por el texto original sigue el interés aunque ya tenga curso.
  -- Si existen varios destinos posibles, requiere revisión humana.
  if v_course is null and (select count(*) from public.interests
    where archived_at is null and person_id=v_person and type='individual' and period_month is not distinct from v_period
      and status in ('registrado','espera_oferta','oferta_enviada','inscripcion_pendiente')
      and public.icic_normalize_topic(requested_topic)=public.icic_normalize_topic(v_topic))>1 then
    raise exception 'ICIC_TOPIC_REVIEW_REQUIRED';
  end if;
  select id into v_interest from public.interests
  where archived_at is null and person_id=v_person and type='individual' and period_month is not distinct from v_period
    and status in ('registrado','espera_oferta','oferta_enviada','inscripcion_pendiente')
    and ((v_course is not null and course_id=v_course)
      or (v_course is null
        and public.icic_normalize_topic(requested_topic)=public.icic_normalize_topic(v_topic)))
  order by created_at,id limit 1 for update;
  if found then
    v_reused := true;
    update public.interests set
      preferred_schedule=coalesce(nullif(btrim(p_payload->>'preferred_schedule'),''),preferred_schedule),
      preferred_level=coalesce(nullif(btrim(p_payload->>'preferred_level'),''),preferred_level)
    where id=v_interest;
  else
    insert into public.interests(person_id,course_id,requested_topic,type,requested_seats,period_month,
      preferred_schedule,preferred_level,status,source)
    values(v_person,v_course,v_topic,'individual',1,v_period,
      nullif(btrim(p_payload->>'preferred_schedule'),''),nullif(btrim(p_payload->>'preferred_level'),''),
      'registrado',v_source) returning id into v_interest;
  end if;
  insert into public.interest_events(interest_id,event_type,channel,notes)
  values(v_interest,case when v_reused then 'consulta_repetida' else 'interes_registrado' end,
    v_source,concat_ws(E'\n','Periodo: '||coalesce(v_period::text,'Sin periodo'),case when v_topic is not null then 'Tema consultado: ' || v_topic end,
      nullif(btrim(p_payload->>'notes'),'')));
  insert into public.interest_capture_requests(request_id,payload,interest_id,reused)
    values(p_request_id,p_payload,v_interest,v_reused);
  return jsonb_build_object('interest_id',v_interest,'reused',v_reused);
end;
$$;
create or replace function public.icic_link_interest(p_interest_id uuid,p_course_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_interest public.interests%rowtype; v_title text;
begin
  select * into v_interest from public.interests where archived_at is null and id=p_interest_id and type='individual';
  if not found then raise exception 'ICIC_INTEREST_NOT_FOUND'; end if;
  perform pg_advisory_xact_lock(hashtextextended('person:' || v_interest.person_id::text, 0));
  select * into v_interest from public.interests where archived_at is null and id=p_interest_id for update;
  if v_interest.course_id=p_course_id then return; end if;
  if v_interest.course_id is not null or v_interest.status not in
    ('registrado','espera_oferta','oferta_enviada','inscripcion_pendiente') then
    raise exception 'ICIC_LINK_CONFLICT';
  end if;
  select title into v_title from public.courses where archived_at is null and id=p_course_id;
  if not found then raise exception 'ICIC_COURSE_NOT_FOUND'; end if;
  if exists(select 1 from public.interests where archived_at is null and person_id=v_interest.person_id
    and course_id=p_course_id and type='individual' and id<>p_interest_id
    and period_month is not distinct from v_interest.period_month
    and status in ('registrado','espera_oferta','oferta_enviada','inscripcion_pendiente')) then
    raise exception 'ICIC_DUPLICATE_LINK';
  end if;
  update public.interests set course_id=p_course_id where id=p_interest_id;
  insert into public.interest_events(interest_id,event_type,notes)
    values(p_interest_id,'curso_vinculado','Vinculado a: ' || v_title);
end;
$$;
create or replace function public.icic_set_interest_period(p_interest_id uuid,p_period text,p_edition_id uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_interest public.interests%rowtype; v_period date:=public.icic_parse_period(p_period); v_edition public.course_editions%rowtype;
begin
  select * into v_interest from public.interests where archived_at is null and id=p_interest_id and type='individual';
  if not found then raise exception 'ICIC_INTEREST_NOT_FOUND'; end if;
  -- Todas las asignaciones bloquean primero edición y después persona.
  if p_edition_id is not null then
    perform pg_advisory_xact_lock(hashtextextended('edition:'||p_edition_id::text,0));
    select * into v_edition from public.course_editions where archived_at is null and id=p_edition_id for update;
    if not found or v_edition.course_id is distinct from v_interest.course_id
      or v_edition.period_month is distinct from v_period or v_period is null
      or v_edition.status<>'borrador' then raise exception 'ICIC_INTEREST_EDITION_MISMATCH'; end if;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('person:'||v_interest.person_id::text,0));
  select * into v_interest from public.interests where archived_at is null and id=p_interest_id for update;
  if v_interest.period_month is not distinct from v_period and v_interest.edition_id is not distinct from p_edition_id then return; end if;
  if v_interest.status not in ('registrado','espera_oferta','oferta_enviada','inscripcion_pendiente')
    or not public.icic_interest_is_pending(v_interest) then raise exception 'ICIC_INTEREST_NOT_PENDING'; end if;
  if exists(select 1 from public.interests i where i.id<>p_interest_id and i.person_id=v_interest.person_id
    and i.type='individual' and i.period_month is not distinct from v_period
    and i.status in ('registrado','espera_oferta','oferta_enviada','inscripcion_pendiente')
    and ((v_interest.course_id is not null and i.course_id=v_interest.course_id)
      or (v_interest.course_id is null and public.icic_normalize_topic(i.requested_topic)=public.icic_normalize_topic(v_interest.requested_topic)))) then
    raise exception 'ICIC_DUPLICATE_PERIOD'; end if;
  update public.interests set period_month=v_period,edition_id=p_edition_id where id=p_interest_id;
  insert into public.interest_events(interest_id,event_type,notes)
  values(p_interest_id,'periodo_actualizado',concat('Periodo: ',coalesce(v_period::text,'Sin periodo'),
    '; edición: ',coalesce(v_edition.label,'Sin edición asignada')));
end;
$$;
create or replace function public.icic_course_interest_counts(
  p_course_ids uuid[] default null,p_period date default null,p_unassigned boolean default false
)
returns table(course_id uuid,title text,people_count bigint,preinscribed_count bigint,confirmed_count bigint)
language sql stable security definer set search_path = '' as $$
  with enrolled as (
    select ed.course_id,e.person_id,ed.period_month,
      bool_or(e.status='confirmada') as confirmed
    from public.enrollments e join public.course_editions ed on ed.id=e.edition_id
    where ed.archived_at is null and e.status in ('preinscrita','confirmada')
    group by ed.course_id,e.person_id,ed.period_month
  ), counts as (
    select c.id,c.title,
      (select count(distinct i.person_id) from public.interests i where i.course_id=c.id
        and public.icic_interest_is_pending(i)
        and (p_period is null or i.period_month=p_period)
        and (not p_unassigned or i.period_month is null)) as pending,
      (select count(distinct e.person_id) from enrolled e where e.course_id=c.id and not e.confirmed
        and (p_period is null or e.period_month=p_period)
        and (not p_unassigned or e.period_month is null)) as preinscribed,
      (select count(distinct e.person_id) from enrolled e where e.course_id=c.id and e.confirmed
        and (p_period is null or e.period_month=p_period)
        and (not p_unassigned or e.period_month is null)) as confirmed
    from public.courses c where c.archived_at is null and (p_course_ids is null or c.id=any(p_course_ids))
  )
  select id,title,pending,preinscribed,confirmed from counts
  where p_course_ids is not null or pending+preinscribed+confirmed>0
  order by pending desc,title,id limit case when p_course_ids is null then 50 else 100 end;
$$;
create or replace function public.icic_individual_interests(
  p_course_id uuid default null,p_topic text default null,p_person_id uuid default null,
  p_outside boolean default false,p_open_only boolean default false,
  p_period date default null,p_unassigned boolean default false,p_edition_id uuid default null
)
returns setof public.interests
language sql stable security definer set search_path = '' as $$
  select i.* from public.interests i where i.archived_at is null and i.type='individual'
    and (p_course_id is null or i.course_id=p_course_id)
    and (p_person_id is null or i.person_id=p_person_id)
    and (p_edition_id is null or i.edition_id=p_edition_id)
    and (p_topic is null or (i.course_id is null
      and public.icic_normalize_topic(i.requested_topic)=public.icic_normalize_topic(p_topic)))
    and (not p_outside or i.course_id is null)
    and (not p_open_only or public.icic_interest_is_pending(i))
    and (p_period is null or i.period_month=p_period)
    and (not p_unassigned or i.period_month is null);
$$;
create or replace function public.icic_interest_topics(p_period date default null,p_unassigned boolean default false)
returns table(topic text,people_count bigint) language sql stable security definer set search_path = '' as $$
  select min(i.requested_topic),count(distinct i.person_id)
  from public.interests i where i.course_id is null and public.icic_interest_is_pending(i)
    and (p_period is null or i.period_month=p_period)
    and (not p_unassigned or i.period_month is null)
  group by public.icic_normalize_topic(i.requested_topic)
  order by count(distinct i.person_id) desc,min(i.requested_topic) limit 50;
$$;
create or replace function public.icic_edition_enrollment_counts(p_edition_ids uuid[])
returns table(edition_id uuid,preinscribed_count bigint,confirmed_count bigint,linked_requests bigint)
language sql stable security definer set search_path = '' as $$
  with persons as (
    select e.edition_id,e.person_id,bool_or(e.status='confirmada') as confirmed
    from public.enrollments e where e.edition_id=any(p_edition_ids)
      and e.status in ('preinscrita','confirmada') group by e.edition_id,e.person_id
  )
  select ed.id,
    (select count(*) from persons p where p.edition_id=ed.id and not p.confirmed),
    (select count(*) from persons p where p.edition_id=ed.id and p.confirmed),
    (select count(*) from public.interests i where i.edition_id=ed.id and public.icic_interest_is_pending(i))
  from public.course_editions ed where ed.archived_at is null and ed.id=any(p_edition_ids) limit 100;
$$;
-- Private inbox for contact identity review. Public callers never receive people or matches.
create table public.portal_interest_requests (
  request_id uuid primary key,
  edition_id uuid not null references public.course_editions(id),
  payload jsonb not null,
  state text not null check (state in ('review','registered','archived')),
  interest_id uuid references public.interests(id),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
alter table public.portal_interest_requests enable row level security;
revoke all on public.portal_interest_requests from public, anon, authenticated;
grant all on public.portal_interest_requests to service_role;

create function public.icic_finish_portal_interest(p_request_id uuid,p_person_id uuid default null,p_shared boolean default false)
returns void language plpgsql security definer set search_path='' as $$
declare r public.portal_interest_requests%rowtype; ed public.course_editions%rowtype; result jsonb; v_payload jsonb;
begin
  select * into r from public.portal_interest_requests where request_id=p_request_id;
  if not found then raise exception 'ICIC_PORTAL_REQUEST_NOT_FOUND'; end if;
  select * into ed from public.course_editions where id=r.edition_id for update;
  perform pg_advisory_xact_lock(hashtextextended('capture:'||p_request_id::text,0));
  select * into r from public.portal_interest_requests where request_id=p_request_id for update;
  if r.state='registered' then return; end if;
  if r.state='archived' or ed.archived_at is not null or not ed.portal_interest_enabled
    or ed.status not in ('borrador','aprobada','publicada')
    or not exists(select 1 from public.courses where id=ed.course_id and active and archived_at is null)
    then raise exception 'ICIC_PORTAL_UNAVAILABLE'; end if;
  -- Preserve the submitted identity; only staff may select an existing person.
  v_payload := jsonb_build_object('person_id',coalesce(p_person_id::text,''),
    'allow_shared_contact',p_shared,'course_id',ed.course_id,'period_month',ed.period_month::text,
    'full_name',r.payload->>'full_name','email',r.payload->>'email','phone_e164',r.payload->>'phone_e164',
    'profession','','employment','','requested_topic','','preferred_schedule','','preferred_level','',
    'source','portal','notes',concat_ws(E'\n','Solicitud desde el catálogo del cliente.',r.payload->>'notes'));
  result := public.icic_capture_interest(p_request_id,v_payload);
  -- Assignment expresses preference only. It does not create an enrollment or reserve a seat.
  update public.interests set edition_id=ed.id where id=(result->>'interest_id')::uuid and edition_id is null;
  insert into public.interest_events(interest_id,event_type,channel,notes)
    values((result->>'interest_id')::uuid,'preferencia_edicion','portal','Edición solicitada: '||ed.id::text);
  update public.portal_interest_requests set state='registered',interest_id=(result->>'interest_id')::uuid,resolved_at=now()
    where request_id=p_request_id;
end;
$$;

create function public.icic_capture_portal_interest(p_request_id uuid,p_edition_id uuid,p_payload jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare r public.portal_interest_requests%rowtype; ed public.course_editions%rowtype;
begin
  if p_request_id is null or p_payload is null or jsonb_typeof(p_payload)<>'object'
    or (p_payload - array['full_name','email','phone_e164','notes'])<>'{}'::jsonb
    or coalesce(length(btrim(p_payload->>'full_name')),0) not between 3 and 160
    or length(coalesce(p_payload->>'notes',''))>1800
    or (coalesce(p_payload->>'email','')='' and coalesce(p_payload->>'phone_e164','')='')
    or length(coalesce(p_payload->>'email',''))>254
    or (coalesce(p_payload->>'email','')<>'' and p_payload->>'email' !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
    or (coalesce(p_payload->>'phone_e164','')<>'' and p_payload->>'phone_e164' !~ '^\+[1-9][0-9]{7,14}$')
    then raise exception 'ICIC_INVALID_INPUT'; end if;
  select * into ed from public.course_editions where id=p_edition_id for update;
  if not found then raise exception 'ICIC_PORTAL_UNAVAILABLE'; end if;
  perform pg_advisory_xact_lock(hashtextextended('capture:'||p_request_id::text,0));
  select * into r from public.portal_interest_requests where request_id=p_request_id;
  if found then
    if r.payload<>p_payload or r.edition_id<>p_edition_id then raise exception 'ICIC_REQUEST_CHANGED'; end if;
    return;
  end if;
  if ed.archived_at is not null or not ed.portal_interest_enabled or ed.period_month is null
    or ed.status not in ('borrador','aprobada','publicada')
    or not exists(select 1 from public.courses where id=ed.course_id and active and archived_at is null)
    then raise exception 'ICIC_PORTAL_UNAVAILABLE'; end if;
  insert into public.portal_interest_requests(request_id,edition_id,payload,state) values(p_request_id,p_edition_id,p_payload,'review');
  begin
    perform public.icic_finish_portal_interest(p_request_id);
  exception when raise_exception then
    if sqlerrm<>'ICIC_CONTACT_REVIEW_REQUIRED' then raise; end if;
    -- Keep the submitted request, without merging identities or leaking existing contacts.
  end;
end;
$$;
revoke all on function public.icic_capture_portal_interest(uuid,uuid,jsonb) from public,anon,authenticated;
revoke all on function public.icic_finish_portal_interest(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.icic_capture_portal_interest(uuid,uuid,jsonb) to service_role;
grant execute on function public.icic_finish_portal_interest(uuid,uuid,boolean) to service_role;

commit;
