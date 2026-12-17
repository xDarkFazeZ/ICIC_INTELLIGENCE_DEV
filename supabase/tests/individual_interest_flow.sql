-- Prueba de integración DEV. Todas las escrituras se revierten.
begin;
do $$
#variable_conflict use_variable
declare
  payload jsonb := jsonb_build_object('person_id','','full_name','PRUEBA SQL · Interés',
    'email','prueba-' || gen_random_uuid()::text || '@example.invalid','phone_e164','',
    'profession','','employment','','allow_shared_contact',false,'course_id','',
    'requested_topic','Tablaróca','preferred_schedule','Sábados','preferred_level','Básico',
    'source','presencial','notes','Prueba de integración que se revierte');
  result jsonb; replay jsonb; request_id uuid:=gen_random_uuid(); interest_id uuid;
  person_id uuid; other_id uuid; course_id uuid; events_before int; people_before int; n int;
begin
  select count(*) into people_before from public.people;
  result:=public.icic_capture_interest(request_id,payload);
  interest_id:=(result->>'interest_id')::uuid;
  select i.person_id into person_id from public.interests i where id=interest_id;
  if person_id is null or (select i.course_id from public.interests i where id=interest_id) is not null then
    raise exception 'TEST: debe crear persona e interés sin curso';
  end if;
  select count(*) into events_before from public.interest_events where interest_events.interest_id=interest_id;
  replay:=public.icic_capture_interest(request_id,payload);
  if replay<>result or (select count(*) from public.interest_events e where e.interest_id=interest_id)<>events_before then
    raise exception 'TEST: el reintento debe ser idempotente';
  end if;
  begin
    perform public.icic_capture_interest(request_id,payload||jsonb_build_object('notes','Cambio'));
    raise exception 'TEST: debe rechazar cambio de payload de un reintento';
  exception when raise_exception then if sqlerrm<>'ICIC_REQUEST_CHANGED' then raise; end if; end;
  begin
    perform public.icic_capture_interest(gen_random_uuid(),payload);
    raise exception 'TEST: debe solicitar revisión del contacto';
  exception when raise_exception then if sqlerrm<>'ICIC_CONTACT_REVIEW_REQUIRED' then raise; end if; end;
  replay:=public.icic_capture_interest(gen_random_uuid(),payload||jsonb_build_object('person_id',person_id,'requested_topic','  TABLAROCA  '));
  if replay->>'interest_id'<>interest_id::text or not (replay->>'reused')::boolean then
    raise exception 'TEST: consulta repetida no debe crear otro interés';
  end if;
  select count(*) into n from public.interest_events e where e.interest_id=interest_id;
  if n<>events_before+1 then raise exception 'TEST: falta historial de consulta repetida'; end if;
  replay:=public.icic_capture_interest(gen_random_uuid(),payload||jsonb_build_object('allow_shared_contact',true,'full_name','PRUEBA SQL · Otra persona'));
  other_id:=(replay->>'interest_id')::uuid;
  if other_id=interest_id then raise exception 'TEST: personas con contacto compartido no se fusionan'; end if;
  select count(*) into n from public.people;
  if n<>people_before+2 then raise exception 'TEST: número de personas incorrecto'; end if;
  begin
    perform public.icic_capture_interest(gen_random_uuid(),payload||jsonb_build_object('email','atomic-'||gen_random_uuid()::text||'@example.invalid','employment','invalido'));
    raise exception 'TEST: entrada inválida debe fallar';
  exception when raise_exception then if sqlerrm<>'ICIC_INVALID_INPUT' then raise; end if; end;
  if (select count(*) from public.people)<>n then raise exception 'TEST: alta inválida dejó una persona huérfana'; end if;
  insert into public.courses(title,slug,active) values('PRUEBA SQL · Tablaroca','prueba-sql-'||gen_random_uuid()::text,false) returning id into course_id;
  perform public.icic_link_interest(interest_id,course_id);
  perform public.icic_link_interest(interest_id,course_id);
  if (select requested_topic from public.interests where id=interest_id)<>'Tablaróca' then raise exception 'TEST: se perdió el tema original'; end if;
  select count(*) into n from public.interest_events e where e.interest_id=interest_id and event_type='curso_vinculado';
  if n<>1 then raise exception 'TEST: vinculación repetida duplicó historial'; end if;
  replay:=public.icic_capture_interest(gen_random_uuid(),payload||jsonb_build_object('person_id',person_id,'requested_topic','TABLAROCA'));
  if replay->>'interest_id'<>interest_id::text or not (replay->>'reused')::boolean then
    raise exception 'TEST: la consulta del tema original debe reutilizar el interés vinculado';
  end if;
  perform public.icic_link_interest(other_id,course_id);
  -- Un duplicado histórico no debe inflar el conteo de personas.
  insert into public.interests(person_id,course_id,type,source,status)
    values(person_id,course_id,'individual','otro','registrado');
  select people_count into n from public.icic_course_interest_counts(array[course_id]);
  if n<>2 then raise exception 'TEST: se deben contar dos personas, no tres solicitudes'; end if;
  update public.interests set status='confirmado' where id=other_id;
  select people_count into n from public.icic_course_interest_counts(array[course_id]);
  if n<>1 then raise exception 'TEST: confirmados no deben contarse como intereses abiertos'; end if;
  update public.interests set status='cerrado_sin_concretar' where id=other_id;
  select people_count into n from public.icic_course_interest_counts(array[course_id]);
  if n<>1 then raise exception 'TEST: intereses cerrados no deben contarse como abiertos'; end if;
  update public.interests set status='registrado' where id=other_id;
  select count(*) into n from public.icic_individual_interests(p_course_id=>course_id,p_open_only=>true);
  if n<>3 then raise exception 'TEST: el filtro de curso debe conservar sus tres solicitudes'; end if;
  select count(*) into n from public.icic_individual_interests(p_course_id=>course_id,p_person_id=>person_id,p_open_only=>true);
  if n<>2 then raise exception 'TEST: el filtro de persona debe excluir a la otra persona'; end if;
  select count(*) into n from public.icic_individual_interests(p_topic=>'TABLAROCA',p_person_id=>person_id,p_open_only=>true);
  if n<>0 then raise exception 'TEST: un tema vinculado no debe aparecer como fuera del catálogo'; end if;
  replay:=public.icic_capture_interest(gen_random_uuid(),payload||jsonb_build_object('person_id',person_id,'requested_topic','Acabados de yeso'));
  begin
    perform public.icic_link_interest((replay->>'interest_id')::uuid,course_id);
    raise exception 'TEST: debe detectar interés duplicado al vincular';
  exception when raise_exception then if sqlerrm<>'ICIC_DUPLICATE_LINK' then raise; end if; end;
  if has_function_privilege('anon','public.icic_capture_interest(uuid,jsonb)','EXECUTE')
    or has_function_privilege('anon','public.icic_course_interest_counts(uuid[],date,boolean)','EXECUTE')
    or has_function_privilege('authenticated','public.icic_individual_interests(uuid,text,uuid,boolean,boolean,date,boolean,uuid)','EXECUTE')
    or has_function_privilege('authenticated','public.icic_link_interest(uuid,uuid)','EXECUTE')
    or not (select relrowsecurity from pg_class where oid='public.interest_capture_requests'::regclass) then
    raise exception 'TEST: permisos o RLS incorrectos';
  end if;
end;
$$;
rollback;
select 'Pruebas de flujo individual completadas; datos revertidos' as result;
