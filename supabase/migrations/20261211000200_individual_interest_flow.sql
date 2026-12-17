-- Captura individual atómica. No crea cursos ni ediciones.
begin;

create table public.interest_capture_requests (
  request_id uuid primary key,
  payload jsonb not null,
  interest_id uuid not null references public.interests(id),
  reused boolean not null,
  created_at timestamptz not null default now()
);
alter table public.interest_capture_requests enable row level security;
revoke all on public.interest_capture_requests from public, anon, authenticated;
grant select, insert on public.interest_capture_requests to service_role;

create function public.icic_normalize_topic(value text) returns text
language sql immutable strict set search_path = '' as $$
  select translate(lower(regexp_replace(btrim(value), '\s+', ' ', 'g')),
    'áéíóúüñ', 'aeiouun');
$$;

create function public.icic_capture_interest(p_request_id uuid, p_payload jsonb)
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
  select id into v_interest from public.interests
  where person_id=v_person and type='individual'
    and status in ('registrado','espera_oferta','oferta_enviada','inscripcion_pendiente')
    and ((v_course is not null and course_id=v_course)
      or (v_course is null and course_id is null
        and public.icic_normalize_topic(requested_topic)=public.icic_normalize_topic(v_topic)))
  order by created_at,id limit 1 for update;
  if found then
    v_reused := true;
    update public.interests set
      preferred_schedule=coalesce(nullif(btrim(p_payload->>'preferred_schedule'),''),preferred_schedule),
      preferred_level=coalesce(nullif(btrim(p_payload->>'preferred_level'),''),preferred_level)
    where id=v_interest;
  else
    insert into public.interests(person_id,course_id,requested_topic,type,requested_seats,
      preferred_schedule,preferred_level,status,source)
    values(v_person,v_course,v_topic,'individual',1,
      nullif(btrim(p_payload->>'preferred_schedule'),''),nullif(btrim(p_payload->>'preferred_level'),''),
      'registrado',v_source) returning id into v_interest;
  end if;
  insert into public.interest_events(interest_id,event_type,channel,notes)
  values(v_interest,case when v_reused then 'consulta_repetida' else 'interes_registrado' end,
    v_source,concat_ws(E'\n',case when v_topic is not null then 'Tema consultado: ' || v_topic end,
      nullif(btrim(p_payload->>'notes'),'')));
  insert into public.interest_capture_requests(request_id,payload,interest_id,reused)
    values(p_request_id,p_payload,v_interest,v_reused);
  return jsonb_build_object('interest_id',v_interest,'reused',v_reused);
end;
$$;

create function public.icic_link_interest(p_interest_id uuid,p_course_id uuid)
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
    and status in ('registrado','espera_oferta','oferta_enviada','inscripcion_pendiente')) then
    raise exception 'ICIC_DUPLICATE_LINK';
  end if;
  update public.interests set course_id=p_course_id where id=p_interest_id;
  insert into public.interest_events(interest_id,event_type,notes)
    values(p_interest_id,'curso_vinculado','Vinculado a: ' || v_title);
end;
$$;

create function public.icic_interest_topics()
returns table(topic text,people_count bigint) language sql stable security definer set search_path = '' as $$
  select min(requested_topic),count(distinct person_id)
  from public.interests
  where type='individual' and course_id is null
    and status in ('registrado','espera_oferta','oferta_enviada','inscripcion_pendiente')
  group by public.icic_normalize_topic(requested_topic)
  order by count(distinct person_id) desc,min(requested_topic) limit 50;
$$;

revoke all on function public.icic_normalize_topic(text) from public,anon,authenticated;
revoke all on function public.icic_capture_interest(uuid,jsonb) from public,anon,authenticated;
revoke all on function public.icic_link_interest(uuid,uuid) from public,anon,authenticated;
revoke all on function public.icic_interest_topics() from public,anon,authenticated;
grant execute on function public.icic_normalize_topic(text) to service_role;
grant execute on function public.icic_capture_interest(uuid,jsonb) to service_role;
grant execute on function public.icic_link_interest(uuid,uuid) to service_role;
grant execute on function public.icic_interest_topics() to service_role;
notify pgrst, 'reload schema';
commit;
