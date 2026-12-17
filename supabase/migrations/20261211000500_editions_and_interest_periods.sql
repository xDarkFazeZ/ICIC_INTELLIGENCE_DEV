-- Catálogo permanente, ediciones y demanda por mes solicitado.
begin;
alter table public.course_editions
  add column label text check(length(label) between 3 and 120),
  add column period_month date check(extract(day from period_month)=1),
  add column notes text check(length(notes)<=2000),
  add column revision integer not null default 1,
  add column creation_payload jsonb;
-- Solo se deriva un mes cuando ya existe una fecha explícita de inicio.
update public.course_editions set period_month=date_trunc('month',start_date)::date where start_date is not null;
alter table public.course_editions add constraint editions_identity_period unique(id,course_id,period_month);
alter table public.interests
  add column period_month date check(extract(day from period_month)=1),
  add column edition_id uuid,
  add constraint interest_edition_period foreign key(edition_id,course_id,period_month)
    references public.course_editions(id,course_id,period_month),
  add constraint interest_edition_requires_period check(edition_id is null or (course_id is not null and period_month is not null));
create index interests_period_course_idx on public.interests(period_month,course_id,person_id,status);
create index editions_period_idx on public.course_editions(period_month,course_id);

create function public.icic_parse_period(value text) returns date
language plpgsql immutable set search_path = '' as $$
begin
  if nullif(value,'') is null then return null; end if;
  if value !~ '^(20[0-9]{2})(-(0[1-9]|1[0-2]))(-01)?$' then raise exception 'ICIC_INVALID_PERIOD'; end if;
  return (left(value,7)||'-01')::date;
end;
$$;

create function public.icic_interest_is_pending(i public.interests) returns boolean
language sql stable security definer set search_path = '' as $$
  select i.type='individual' and i.status in ('registrado','espera_oferta','oferta_enviada','inscripcion_pendiente')
    and not exists(select 1 from public.enrollments e join public.course_editions ed on ed.id=e.edition_id
      where e.person_id=i.person_id and ed.course_id=i.course_id and i.period_month is not null
        and ed.period_month=i.period_month and e.status in ('preinscrita','confirmada'));
$$;

create function public.icic_save_edition(p_id uuid,p_revision integer,p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  current_row public.course_editions%rowtype;
  v_course uuid:=nullif(p_payload->>'course_id','')::uuid;
  v_period date:=public.icic_parse_period(p_payload->>'period_month');
  v_start date:=nullif(p_payload->>'start_date','')::date;
  v_end date:=nullif(p_payload->>'end_date','')::date;
  v_label text:=btrim(p_payload->>'label');
  v_status text:=p_payload->>'status';
  v_capacity integer:=(p_payload->>'capacity')::integer;
  v_min integer:=(p_payload->>'min_participants')::integer;
  v_base numeric:=nullif(p_payload->>'public_base','')::numeric;
  v_tax numeric:=coalesce(nullif(p_payload->>'public_tax','')::numeric,0);
begin
  if p_id is null or p_revision is null or p_revision<0 or p_payload is null
    or v_period is null or v_course is null or coalesce(length(v_label),0) not between 3 and 120
    or v_status is null or v_status not in ('borrador','finalizada','cancelada')
    or coalesce(p_payload->>'origin','') not in ('institucional','demanda')
    or coalesce(p_payload->>'modality','') not in ('','presencial','virtual','hibrida')
    or v_capacity is null or v_min is null or v_min<1 or v_capacity<v_min or v_capacity>10000
    or length(p_payload->>'location')>300 or length(p_payload->>'syllabus')>12000 or length(p_payload->>'notes')>2000
    or (v_start is not null and date_trunc('month',v_start)::date<>v_period)
    or (v_end is not null and v_start is null) or v_end<v_start
    or v_base<0 or v_base>9999999999.99 or v_tax<0 or v_tax>9999999999.99
    or (v_base is null and v_tax<>0) then raise exception 'ICIC_INVALID_EDITION'; end if;
  if v_status='finalizada' and (v_start is null or v_end is null
    or v_end>(now() at time zone 'America/Mexico_City')::date) then raise exception 'ICIC_EDITION_NOT_FINISHED'; end if;
  if not exists(select 1 from public.courses where id=v_course) then raise exception 'ICIC_COURSE_NOT_FOUND'; end if;
  perform pg_advisory_xact_lock(hashtextextended('edition:'||p_id::text,0));
  select * into current_row from public.course_editions where id=p_id for update;
  if found then
    if p_revision=0 then
      if current_row.creation_payload=p_payload then return p_id; end if;
      raise exception 'ICIC_REQUEST_CHANGED';
    end if;
    if current_row.revision<>p_revision then raise exception 'ICIC_EDITION_CONFLICT'; end if;
    if current_row.status not in ('borrador','finalizada','cancelada') then raise exception 'ICIC_EDITION_WORKFLOW_REQUIRED'; end if;
    if current_row.course_id<>v_course then raise exception 'ICIC_EDITION_COURSE_IMMUTABLE'; end if;
    if current_row.period_month is distinct from v_period and
      (exists(select 1 from public.interests where edition_id=p_id)
       or exists(select 1 from public.enrollments where edition_id=p_id)) then raise exception 'ICIC_EDITION_PERIOD_IN_USE'; end if;
    if v_status='cancelada' and current_row.status<>'cancelada' and exists(
      select 1 from public.enrollments where edition_id=p_id and status in ('preinscrita','confirmada')) then
      raise exception 'ICIC_EDITION_HAS_ENROLLMENTS'; end if;
  elsif p_revision<>0 then raise exception 'ICIC_EDITION_NOT_FOUND';
  end if;
  if v_capacity<(select count(*) from public.enrollments where edition_id=p_id and status='confirmada') then
    raise exception 'ICIC_EDITION_CAPACITY'; end if;
  if p_revision=0 then
    insert into public.course_editions(id,course_id,label,period_month,origin,status,start_date,end_date,
      modality,location,syllabus,min_participants,capacity,notes,creation_payload)
    values(p_id,v_course,v_label,v_period,p_payload->>'origin',v_status,v_start,v_end,
      nullif(p_payload->>'modality',''),nullif(btrim(p_payload->>'location'),''),nullif(btrim(p_payload->>'syllabus'),''),
      v_min,v_capacity,nullif(btrim(p_payload->>'notes'),''),p_payload);
  else
    update public.course_editions set label=v_label,period_month=v_period,origin=p_payload->>'origin',
      status=v_status,start_date=v_start,end_date=v_end,modality=nullif(p_payload->>'modality',''),
      location=nullif(btrim(p_payload->>'location'),''),syllabus=nullif(btrim(p_payload->>'syllabus'),''),
      min_participants=v_min,capacity=v_capacity,notes=nullif(btrim(p_payload->>'notes'),''),revision=revision+1
    where id=p_id;
  end if;
  if v_base is null then
    if exists(select 1 from public.enrollments e join public.edition_prices ep on ep.id=e.edition_price_id
      where ep.edition_id=p_id and ep.price_type='publico') then raise exception 'ICIC_EDITION_PRICE_IN_USE'; end if;
    delete from public.edition_prices where edition_id=p_id and price_type='publico';
  else
    insert into public.edition_prices(edition_id,price_type,base_amount,tax_amount,currency)
    values(p_id,'publico',v_base,v_tax,'MXN') on conflict(edition_id,price_type)
      do update set base_amount=excluded.base_amount,tax_amount=excluded.tax_amount;
  end if;
  return p_id;
end;
$$;

create function public.icic_set_interest_period(p_interest_id uuid,p_period text,p_edition_id uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_interest public.interests%rowtype; v_period date:=public.icic_parse_period(p_period); v_edition public.course_editions%rowtype;
begin
  select * into v_interest from public.interests where id=p_interest_id and type='individual';
  if not found then raise exception 'ICIC_INTEREST_NOT_FOUND'; end if;
  -- Todas las asignaciones bloquean primero edición y después persona.
  if p_edition_id is not null then
    perform pg_advisory_xact_lock(hashtextextended('edition:'||p_edition_id::text,0));
    select * into v_edition from public.course_editions where id=p_edition_id for update;
    if not found or v_edition.course_id is distinct from v_interest.course_id
      or v_edition.period_month is distinct from v_period or v_period is null
      or v_edition.status<>'borrador' then raise exception 'ICIC_INTEREST_EDITION_MISMATCH'; end if;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('person:'||v_interest.person_id::text,0));
  select * into v_interest from public.interests where id=p_interest_id for update;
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
  if v_source is null or v_source not in ('whatsapp','telefono','presencial','otro')
     or (v_course is null and (v_topic is null or length(v_topic)<3))
     or length(v_topic)>180 or length(p_payload->>'notes')>2000
     or length(p_payload->>'preferred_schedule')>300
     or length(p_payload->>'preferred_level')>100 then
    raise exception 'ICIC_INVALID_INPUT';
  end if;
  if v_course is not null and not exists(select 1 from public.courses where id=v_course) then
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
      select 1 from public.people where (v_email is not null and lower(email)=v_email)
        or (v_phone is not null and phone_e164=v_phone)
    ) then raise exception 'ICIC_CONTACT_REVIEW_REQUIRED'; end if;
    insert into public.people(full_name,email,phone_e164,profession,employment)
    values(btrim(p_payload->>'full_name'),v_email,v_phone,
      nullif(btrim(p_payload->>'profession'),''),nullif(p_payload->>'employment','')) returning id into v_person;
  elsif not exists(select 1 from public.people where id=v_person) then
    raise exception 'ICIC_PERSON_NOT_FOUND';
  end if;
  -- Serializa consultas y vinculaciones de una misma persona.
  perform pg_advisory_xact_lock(hashtextextended('person:' || v_person::text, 0));
  -- Una consulta por el texto original sigue el interés aunque ya tenga curso.
  -- Si existen varios destinos posibles, requiere revisión humana.
  if v_course is null and (select count(*) from public.interests
    where person_id=v_person and type='individual' and period_month is not distinct from v_period
      and status in ('registrado','espera_oferta','oferta_enviada','inscripcion_pendiente')
      and public.icic_normalize_topic(requested_topic)=public.icic_normalize_topic(v_topic))>1 then
    raise exception 'ICIC_TOPIC_REVIEW_REQUIRED';
  end if;
  select id into v_interest from public.interests
  where person_id=v_person and type='individual' and period_month is not distinct from v_period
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
  select * into v_interest from public.interests where id=p_interest_id and type='individual';
  if not found then raise exception 'ICIC_INTEREST_NOT_FOUND'; end if;
  perform pg_advisory_xact_lock(hashtextextended('person:' || v_interest.person_id::text, 0));
  select * into v_interest from public.interests where id=p_interest_id for update;
  if v_interest.course_id=p_course_id then return; end if;
  if v_interest.course_id is not null or v_interest.status not in
    ('registrado','espera_oferta','oferta_enviada','inscripcion_pendiente') then
    raise exception 'ICIC_LINK_CONFLICT';
  end if;
  select title into v_title from public.courses where id=p_course_id;
  if not found then raise exception 'ICIC_COURSE_NOT_FOUND'; end if;
  if exists(select 1 from public.interests where person_id=v_interest.person_id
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

drop function public.icic_course_interest_counts(uuid[]);
drop function public.icic_individual_interests(uuid,text,uuid,boolean,boolean);
drop function public.icic_interest_topics();

create function public.icic_course_interest_counts(
  p_course_ids uuid[] default null,p_period date default null,p_unassigned boolean default false
)
returns table(course_id uuid,title text,people_count bigint,preinscribed_count bigint,confirmed_count bigint)
language sql stable security definer set search_path = '' as $$
  with enrolled as (
    select ed.course_id,e.person_id,ed.period_month,
      bool_or(e.status='confirmada') as confirmed
    from public.enrollments e join public.course_editions ed on ed.id=e.edition_id
    where e.status in ('preinscrita','confirmada')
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
    from public.courses c where p_course_ids is null or c.id=any(p_course_ids)
  )
  select id,title,pending,preinscribed,confirmed from counts
  where p_course_ids is not null or pending+preinscribed+confirmed>0
  order by pending desc,title,id limit case when p_course_ids is null then 50 else 100 end;
$$;

create function public.icic_individual_interests(
  p_course_id uuid default null,p_topic text default null,p_person_id uuid default null,
  p_outside boolean default false,p_open_only boolean default false,
  p_period date default null,p_unassigned boolean default false,p_edition_id uuid default null
)
returns setof public.interests
language sql stable security definer set search_path = '' as $$
  select i.* from public.interests i where i.type='individual'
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

create function public.icic_interest_topics(p_period date default null,p_unassigned boolean default false)
returns table(topic text,people_count bigint) language sql stable security definer set search_path = '' as $$
  select min(i.requested_topic),count(distinct i.person_id)
  from public.interests i where i.course_id is null and public.icic_interest_is_pending(i)
    and (p_period is null or i.period_month=p_period)
    and (not p_unassigned or i.period_month is null)
  group by public.icic_normalize_topic(i.requested_topic)
  order by count(distinct i.person_id) desc,min(i.requested_topic) limit 50;
$$;

revoke all on function public.icic_parse_period(text) from public,anon,authenticated;
create function public.icic_edition_enrollment_counts(p_edition_ids uuid[])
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
    (select count(*) from public.interests i where i.edition_id=ed.id and i.type='individual')
  from public.course_editions ed where ed.id=any(p_edition_ids) limit 100;
$$;
revoke all on function public.icic_edition_enrollment_counts(uuid[]) from public,anon,authenticated;
grant execute on function public.icic_edition_enrollment_counts(uuid[]) to service_role;
revoke all on function public.icic_interest_is_pending(public.interests) from public,anon,authenticated;
revoke all on function public.icic_save_edition(uuid,integer,jsonb) from public,anon,authenticated;
revoke all on function public.icic_set_interest_period(uuid,text,uuid) from public,anon,authenticated;
revoke all on function public.icic_course_interest_counts(uuid[],date,boolean) from public,anon,authenticated;
revoke all on function public.icic_individual_interests(uuid,text,uuid,boolean,boolean,date,boolean,uuid) from public,anon,authenticated;
revoke all on function public.icic_interest_topics(date,boolean) from public,anon,authenticated;
grant execute on function public.icic_parse_period(text) to service_role;
grant execute on function public.icic_interest_is_pending(public.interests) to service_role;
grant execute on function public.icic_save_edition(uuid,integer,jsonb) to service_role;
grant execute on function public.icic_set_interest_period(uuid,text,uuid) to service_role;
grant execute on function public.icic_course_interest_counts(uuid[],date,boolean) to service_role;
grant execute on function public.icic_individual_interests(uuid,text,uuid,boolean,boolean,date,boolean,uuid) to service_role;
grant execute on function public.icic_interest_topics(date,boolean) to service_role;
notify pgrst, 'reload schema';
commit;
 
