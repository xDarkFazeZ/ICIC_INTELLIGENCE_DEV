-- Caso Revit: un curso, dos ediciones, 10 confirmados en enero y 5 interesados en febrero.
-- Las inscripciones son fixtures transaccionales: no ejecuta pagos ni comunicaciones.
begin;
do $$
declare
  v_course uuid:=gen_random_uuid();v_jan uuid:=gen_random_uuid();v_feb uuid:=gen_random_uuid();
  v_person uuid;v_first uuid;v_order uuid;v_interest uuid;v_result jsonb;v_jan_payload jsonb;v_feb_payload jsonb;v_payload jsonb;
  v_counts record;v_count integer;v_no_period uuid;
begin
  insert into public.courses(id,title,slug,active)values(v_course,'PRUEBA SQL · Revit I','prueba-sql-revit-'||v_course::text,false);
  v_jan_payload:=jsonb_build_object('course_id',v_course,'label','Enero 2026','period_month','2026-01-01','origin','institucional','status','finalizada',
    'start_date','2026-01-10','end_date','2026-01-20','modality','presencial','location','Aula ficticia','syllabus','Temario de prueba','min_participants',1,'capacity',20,'notes','Prueba con rollback','public_base','0','public_tax','0');
  perform public.icic_save_edition(v_jan,0,v_jan_payload);
  perform public.icic_save_edition(v_jan,0,v_jan_payload);
  v_feb_payload:=v_jan_payload||jsonb_build_object('label','Febrero 2026','period_month','2026-02-01','origin','demanda','status','borrador','start_date','2026-02-10','end_date','2026-02-20','public_base','1500');
  perform public.icic_save_edition(v_feb,0,v_feb_payload);
  select count(*) into v_count from public.course_editions where course_id=v_course;
  if v_count<>2 then raise exception 'TEST: dos ediciones sin duplicar el curso ni el reintento'; end if;
  v_payload:=jsonb_build_object('person_id','','full_name','PRUEBA SQL Revit','email','','phone_e164','','profession','','employment','',
    'allow_shared_contact',false,'course_id',v_course,'requested_topic','','period_month','2026-01-01','preferred_schedule','','preferred_level','','source','otro','notes','Prueba de periodos con rollback');
  for n in 1..10 loop
    v_result:=public.icic_capture_interest(gen_random_uuid(),v_payload||jsonb_build_object('email','revit-'||gen_random_uuid()::text||'@example.invalid'));
    select person_id into v_person from public.interests where id=(v_result->>'interest_id')::uuid;
    if n=1 then v_first:=v_person;end if;
    insert into public.registration_orders(edition_id,contact_id,source)values(v_jan,v_person,'otro') returning id into v_order;
    insert into public.enrollments(order_id,edition_id,person_id,interest_id,quoted_total,status)
      values(v_order,v_jan,v_person,(v_result->>'interest_id')::uuid,0,'confirmada');
  end loop;
  select * into v_counts from public.icic_course_interest_counts(array[v_course],'2026-01-01');
  if v_counts.people_count<>0 or v_counts.confirmed_count<>10 or v_counts.preinscribed_count<>0 then
    raise exception 'TEST: enero debe tener diez confirmados y cero interesados pendientes'; end if;
  for n in 1..5 loop
    v_result:=public.icic_capture_interest(gen_random_uuid(),v_payload||jsonb_build_object(
      'person_id',case when n=1 then v_first::text else '' end,'email','revit-'||gen_random_uuid()::text||'@example.invalid','period_month','2026-02-01'));
    v_interest:=(v_result->>'interest_id')::uuid;
    if n=1 then
      -- La misma persona confirmó enero: aún puede interesarse en febrero.
      perform public.icic_set_interest_period(v_interest,'2026-02',v_feb);
      v_result:=public.icic_capture_interest(gen_random_uuid(),v_payload||jsonb_build_object('person_id',v_first,'period_month','2026-02'));
      if v_result->>'interest_id'<>v_interest::text or not(v_result->>'reused')::boolean then raise exception 'TEST: consulta repetida en febrero duplicada';end if;
      begin
        perform public.icic_set_interest_period(v_interest,'2026-02',v_jan);
        raise exception 'TEST: aceptó edición de otro mes';
      exception when raise_exception then if sqlerrm<>'ICIC_INTEREST_EDITION_MISMATCH' then raise;end if;end;
    end if;
  end loop;
  select * into v_counts from public.icic_course_interest_counts(array[v_course],'2026-02-01');
  if v_counts.people_count<>5 or v_counts.confirmed_count<>0 or v_counts.preinscribed_count<>0 then
    raise exception 'TEST: febrero debe tener cinco pendientes sin sumar los diez de enero';end if;
  select count(*) into v_count from public.icic_individual_interests(p_course_id=>v_course,p_period=>'2026-02-01',p_open_only=>true);
  if v_count<>5 then raise exception 'TEST: listado de febrero distinto al conteo';end if;
  select count(*) into v_count from public.icic_individual_interests(p_course_id=>v_course,p_period=>'2026-01-01',p_open_only=>false);
  if v_count<>10 then raise exception 'TEST: se perdió el historial de enero';end if;
  begin
    perform public.icic_save_edition(v_feb,1,v_feb_payload||jsonb_build_object('period_month','2026-03-01','start_date','2026-03-10','end_date','2026-03-20'));
    raise exception 'TEST: se cambió el periodo de una edición con intereses';
  exception when raise_exception then if sqlerrm<>'ICIC_EDITION_PERIOD_IN_USE' then raise;end if;end;
  perform public.icic_save_edition(v_feb,1,v_feb_payload||jsonb_build_object('label','Febrero actualizado'));
  begin
    perform public.icic_save_edition(v_feb,1,v_feb_payload);
    raise exception 'TEST: edición obsoleta sobrescrita';
  exception when raise_exception then if sqlerrm<>'ICIC_EDITION_CONFLICT' then raise;end if;end;
  v_result:=public.icic_capture_interest(gen_random_uuid(),v_payload||jsonb_build_object('person_id',v_first,'period_month',''));
  v_no_period:=(v_result->>'interest_id')::uuid;
  if (select period_month from public.interests where id=v_no_period) is not null then raise exception 'TEST: se inventó un periodo';end if;
  begin
    perform public.icic_set_interest_period(v_no_period,'2026-02',null);
    raise exception 'TEST: no detectó duplicado al asignar periodo';
  exception when raise_exception then if sqlerrm<>'ICIC_DUPLICATE_PERIOD' then raise;end if;end;
  select * into v_counts from public.icic_course_interest_counts(array[v_course],null,true);
  if v_counts.people_count<>1 then raise exception 'TEST: sin periodo se mezcló con meses conocidos';end if;
  select * into v_counts from public.icic_edition_enrollment_counts(array[v_jan,v_feb]) where edition_id=v_jan;
  if v_counts.confirmed_count<>10 then raise exception 'TEST: confirmados por edición incorrectos';end if;
  insert into public.registration_orders(edition_id,contact_id,source)values(v_feb,v_first,'otro')returning id into v_order;
  insert into public.enrollments(order_id,edition_id,person_id,quoted_total,status)values(v_order,v_feb,v_first,1500,'preinscrita');
  select * into v_counts from public.icic_course_interest_counts(array[v_course],'2026-02-01');
  if v_counts.people_count<>4 or v_counts.preinscribed_count<>1 or v_counts.confirmed_count<>0 then raise exception 'TEST: preinscrito contado dos veces en febrero';end if;
  if has_function_privilege('anon','public.icic_save_edition(uuid,integer,jsonb)','EXECUTE') or
    has_function_privilege('authenticated','public.icic_set_interest_period(uuid,text,uuid)','EXECUTE') then raise exception 'TEST: acceso público a escrituras';end if;
end;
$$;
rollback;
select 'Un curso; enero: 10 confirmados; febrero: 5 interesados. Pruebas completadas y datos revertidos.' as result;
