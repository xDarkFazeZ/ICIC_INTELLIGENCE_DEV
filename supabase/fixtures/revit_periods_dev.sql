-- SOLO DEV igxhaubdnfdyfmogadkd. Fixture ficticio; enero gratuito. Sin pagos ni mensajes reales.
-- Curso y ediciones creados desde la UI. Transacción repetible con claves estables.
begin;
do $$
declare
  v_course uuid:='8c05c2f5-0097-45fe-843f-3a2325d60748';
  v_jan uuid:='ae73ea4c-3bc1-4977-9d87-b1bfc7f9bb79';
  v_feb uuid:='f71f7e87-45ea-4c49-883c-b9860ab29124';
  v_base jsonb;v_result jsonb;v_person uuid;v_interest uuid;v_order uuid;v_price uuid;
  v_key uuid;v_row public.course_editions%rowtype;v_count integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('icic-demo-revit-periods-20261211',0));
  if not exists(select 1 from public.courses where id=v_course and slug='prueba-revit-i' and title='PRUEBA · Revit I')
    or not exists(select 1 from public.course_editions where id=v_jan and course_id=v_course and period_month='2026-01-01')
    or not exists(select 1 from public.course_editions where id=v_feb and course_id=v_course and period_month='2026-02-01' and status='borrador') then
    raise exception 'FIXTURE: curso/ediciones de prueba no coinciden';end if;
  select id into v_price from public.edition_prices where edition_id=v_jan and price_type='publico' and base_amount=0 and tax_amount=0;
  if v_price is null then raise exception 'FIXTURE: enero debe ser gratuito';end if;
  if not exists(select 1 from public.interests i join public.people p on p.id=i.person_id where
    i.id='3bd90c95-8146-47d6-9cbb-5bfbc734017b' and i.course_id=v_course and i.period_month='2026-02-01'
    and i.edition_id=v_feb and p.email='revit.periods.20261211.feb01@example.invalid') then
    raise exception 'FIXTURE: falta solicitud de prueba capturada en UI';end if;
  v_base:=jsonb_build_object('person_id','','full_name','','email','','phone_e164','','profession','','employment','',
    'allow_shared_contact',false,'course_id',v_course,'requested_topic','','period_month','','preferred_schedule','',
    'preferred_level','','source','otro','notes','FIXTURE DEV Revit enero/febrero 2026; sin participantes, pagos ni mensajes reales.');
  for n in 1..10 loop
    v_key:=md5('icic-demo-revit-periods-20261211:jan:'||n::text)::uuid;
    v_result:=public.icic_capture_interest(v_key,v_base||jsonb_build_object('full_name','PRUEBA · Revit Enero '||lpad(n::text,2,'0'),
      'email','revit.periods.20261211.jan'||lpad(n::text,2,'0')||'@example.invalid','period_month','2026-01-01'));
    v_interest:=(v_result->>'interest_id')::uuid;
    select person_id into v_person from public.interests where id=v_interest;
    if (select edition_id from public.interests where id=v_interest) is null then
      perform public.icic_set_interest_period(v_interest,'2026-01',v_jan);end if;
    v_key:=md5('icic-demo-revit-periods-20261211:order:'||n::text)::uuid;
    select id into v_order from public.registration_orders where idempotency_key=v_key;
    if v_order is null then insert into public.registration_orders(edition_id,contact_id,source,idempotency_key)
      values(v_jan,v_person,'otro',v_key)returning id into v_order;end if;
    if not exists(select 1 from public.enrollments where order_id=v_order and edition_id=v_jan and person_id=v_person) then
      insert into public.enrollments(order_id,edition_id,person_id,interest_id,edition_price_id,quoted_total,status,confirmed_at)
      values(v_order,v_jan,v_person,v_interest,v_price,0,'confirmada',now());end if;
  end loop;
  for n in 2..5 loop
    v_key:=md5('icic-demo-revit-periods-20261211:feb:'||n::text)::uuid;
    v_result:=public.icic_capture_interest(v_key,v_base||jsonb_build_object('full_name','PRUEBA · Revit Febrero '||lpad(n::text,2,'0'),
      'email','revit.periods.20261211.feb'||lpad(n::text,2,'0')||'@example.invalid','period_month','2026-02-01'));
    v_interest:=(v_result->>'interest_id')::uuid;
    if (select edition_id from public.interests where id=v_interest) is null then
      perform public.icic_set_interest_period(v_interest,'2026-02',v_feb);end if;
  end loop;
  select * into v_row from public.course_editions where id=v_jan;
  if v_row.status='borrador' then
    perform public.icic_save_edition(v_jan,v_row.revision,jsonb_build_object('course_id',v_course,'label',v_row.label,
      'period_month','2026-01-01','origin',v_row.origin,'status','finalizada','start_date',v_row.start_date::text,'end_date',v_row.end_date::text,
      'modality',coalesce(v_row.modality,''),'location',coalesce(v_row.location,''),'syllabus',coalesce(v_row.syllabus,''),
      'min_participants',v_row.min_participants,'capacity',v_row.capacity,'notes',coalesce(v_row.notes,''),'public_base','0','public_tax','0'));
  elsif v_row.status<>'finalizada' then raise exception 'FIXTURE: estado de enero cambió';end if;
  select people_count into v_count from public.icic_course_interest_counts(array[v_course],'2026-02-01');
  if v_count<>5 then raise exception 'FIXTURE: febrero debe tener cinco interesados';end if;
  select confirmed_count into v_count from public.icic_course_interest_counts(array[v_course],'2026-01-01');
  if v_count<>10 then raise exception 'FIXTURE: enero debe tener diez confirmados';end if;
end;
$$;
commit;
select 'Fixture DEV: 1 curso, 2 ediciones, enero 10 confirmados, febrero 5 interesados.' as result;
