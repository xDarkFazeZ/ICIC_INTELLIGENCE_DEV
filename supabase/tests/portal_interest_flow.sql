begin;
do $$
declare c uuid:=gen_random_uuid(); ed uuid:=gen_random_uuid(); k uuid:=gen_random_uuid(); k2 uuid:=gen_random_uuid(); k3 uuid:=gen_random_uuid();
  i public.interests%rowtype; receipt public.portal_interest_requests%rowtype; p jsonb; person uuid;
begin
  insert into public.courses(id,title,slug,active) values(c,'TEST portal rollback','test-portal-'||c,true);
  insert into public.course_editions(id,course_id,origin,status,period_month,label,min_participants,capacity,portal_interest_enabled)
    values(ed,c,'institucional','borrador','2027-01-01','Enero',5,null,true);
  p:=jsonb_build_object('full_name','TEST portal rollback','email','portal.'||k||'@example.invalid','phone_e164','','notes','Prueba reversible');
  perform public.icic_capture_portal_interest(k,ed,p);
  perform public.icic_capture_portal_interest(k,ed,p);
  select * into receipt from public.portal_interest_requests where request_id=k;
  select * into i from public.interests where id=receipt.interest_id;
  person:=i.person_id;
  if receipt.state<>'registered' or i.id is null or i.course_id<>c or i.edition_id<>ed or i.period_month<>'2027-01-01' or i.source<>'portal'
    or i.requested_seats<>1 or (select count(*) from public.interests where course_id=c)<>1
    then raise exception 'TEST: portal capture/replay/course/period/source incorrect'; end if;
  if exists(select 1 from public.enrollments where edition_id=ed) then raise exception 'TEST: interest created enrollment'; end if;
  begin
    perform public.icic_capture_portal_interest(k,ed,p||'{"notes":"changed"}'::jsonb);
    raise exception 'TEST: changed idempotency key accepted';
  exception when raise_exception then if sqlerrm<>'ICIC_REQUEST_CHANGED' then raise; end if; end;
  begin
    perform public.icic_capture_portal_interest(gen_random_uuid(),ed,p||jsonb_build_object('person_id',person));
    raise exception 'TEST: client identity accepted';
  exception when raise_exception then if sqlerrm<>'ICIC_INVALID_INPUT' then raise; end if; end;
  -- Contact match remains private, retained for staff verification, with no duplicate person or interest.
  perform public.icic_capture_portal_interest(k2,ed,p);
  if not exists(select 1 from public.portal_interest_requests where request_id=k2 and state='review' and interest_id is null)
    or (select count(*) from public.people where email=p->>'email')<>1
    then raise exception 'TEST: matching contact not queued atomically'; end if;
  perform public.icic_finish_portal_interest(k2,person,false);
  perform public.icic_finish_portal_interest(k2,person,false);
  if (select interest_id from public.portal_interest_requests where request_id=k2)<>i.id
    or (select count(*) from public.interests where course_id=c)<>1
    or (select people_count from public.icic_course_interest_counts(array[c],'2027-01-01'))<>1
    then raise exception 'TEST: staff resolution did not reuse same person/course/period'; end if;
  perform public.icic_capture_portal_interest(k3,ed,p||'{"full_name":"Otra persona"}'::jsonb);
  perform public.icic_finish_portal_interest(k3,null,true);
  if (select count(*) from public.people where email=p->>'email')<>2
    or (select people_count from public.icic_course_interest_counts(array[c],'2027-01-01'))<>2
    then raise exception 'TEST: explicit shared contact failed'; end if;
  update public.interests set archived_at=now() where course_id=c;
  if (select people_count from public.icic_course_interest_counts(array[c],'2027-01-01'))<>0
    or exists(select 1 from public.icic_individual_interests(p_course_id=>c))
    then raise exception 'TEST: archived requests still visible/countable'; end if;
  update public.course_editions set portal_interest_enabled=false where id=ed;
  begin
    perform public.icic_capture_portal_interest(gen_random_uuid(),ed,p);
    raise exception 'TEST: disabled edition accepted';
  exception when raise_exception then if sqlerrm<>'ICIC_PORTAL_UNAVAILABLE' then raise; end if; end;
  update public.course_editions set portal_interest_enabled=true,visibility='privada' where id=ed;
  begin
    perform public.icic_capture_portal_interest(gen_random_uuid(),ed,p);
    raise exception 'TEST: private edition accepted';
  exception when raise_exception then if sqlerrm<>'ICIC_PORTAL_UNAVAILABLE' then raise; end if; end;
  if has_function_privilege('anon','public.icic_capture_portal_interest(uuid,uuid,jsonb)','execute')
    or has_function_privilege('authenticated','public.icic_finish_portal_interest(uuid,uuid,boolean)','execute')
    or has_table_privilege('anon','public.portal_interest_requests','select')
    then raise exception 'TEST: private functions/data exposed'; end if;
end $$;
rollback;
