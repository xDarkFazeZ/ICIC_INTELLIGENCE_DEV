-- Reutiliza el interés al volver a consultar su tema original después de vincularlo.
begin;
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
    where person_id=v_person and type='individual'
      and status in ('registrado','espera_oferta','oferta_enviada','inscripcion_pendiente')
      and public.icic_normalize_topic(requested_topic)=public.icic_normalize_topic(v_topic))>1 then
    raise exception 'ICIC_TOPIC_REVIEW_REQUIRED';
  end if;
  select id into v_interest from public.interests
  where person_id=v_person and type='individual'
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
notify pgrst, 'reload schema';
commit;

