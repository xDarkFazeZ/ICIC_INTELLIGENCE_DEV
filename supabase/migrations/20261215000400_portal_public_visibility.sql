-- Require a public edition even when an interest opt-in flag is present.
begin;
create or replace function public.icic_finish_portal_interest(p_request_id uuid,p_person_id uuid default null,p_shared boolean default false)
returns void language plpgsql security definer set search_path='' as $$
declare r public.portal_interest_requests%rowtype; ed public.course_editions%rowtype; result jsonb; v_payload jsonb;
begin
  select * into r from public.portal_interest_requests where request_id=p_request_id;
  if not found then raise exception 'ICIC_PORTAL_REQUEST_NOT_FOUND'; end if;
  select * into ed from public.course_editions where id=r.edition_id for update;
  perform pg_advisory_xact_lock(hashtextextended('capture:'||p_request_id::text,0));
  select * into r from public.portal_interest_requests where request_id=p_request_id for update;
  if r.state='registered' then return; end if;
  if r.state='archived' or ed.archived_at is not null or not ed.portal_interest_enabled or ed.visibility<>'publica'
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

create or replace function public.icic_capture_portal_interest(p_request_id uuid,p_edition_id uuid,p_payload jsonb)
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
  if ed.archived_at is not null or not ed.portal_interest_enabled or ed.visibility<>'publica' or ed.period_month is null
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
