-- Pruebas de integración con ROLLBACK: ningún registro de negocio permanece.
begin;
do $$
declare
  c uuid:=gen_random_uuid(); sibling uuid:=gen_random_uuid(); e uuid:=gen_random_uuid();
  person_id uuid:=gen_random_uuid(); review jsonb; revision text; interest_id uuid:=gen_random_uuid();
begin
  if has_function_privilege('anon','public.icic_delete_course(uuid,text,text)','execute')
    or has_function_privilege('authenticated','public.icic_delete_course(uuid,text,text)','execute')
    or has_function_privilege('anon','public.icic_course_deletion_review(uuid)','execute')
    or has_function_privilege('authenticated','public.icic_course_deletion_review(uuid)','execute')
    or not has_function_privilege('service_role','public.icic_delete_course(uuid,text,text)','execute')
    then raise exception 'TEST: permisos incorrectos'; end if;
  insert into public.courses(id,title,slug,active) values(c,'PRUEBA SQL eliminar','prueba-delete-'||c,false),(sibling,'PRUEBA SQL eliminar','prueba-delete-'||sibling,false);
  review:=public.icic_course_deletion_review(c); revision:=review->>'revision';
  if not (review->>'can_delete')::boolean or (review->'course'->>'id')::uuid<>c
    then raise exception 'TEST: revisión no corresponde al curso'; end if;
  begin
    perform public.icic_delete_course(c,revision,'no');
    raise exception 'TEST: eliminó sin confirmación';
  exception when raise_exception then if sqlerrm<>'ICIC_DELETE_CONFIRMATION_REQUIRED' then raise; end if; end;
  update public.courses set description='Cambio posterior a revisión' where id=c;
  begin
    perform public.icic_delete_course(c,revision,'ELIMINAR');
    raise exception 'TEST: aceptó revisión obsoleta';
  exception when raise_exception then if sqlerrm<>'ICIC_DELETE_CONFLICT' then raise; end if; end;
  review:=public.icic_course_deletion_review(c); revision:=review->>'revision';
  insert into public.course_editions(id,course_id,origin,status,min_participants,capacity,archived_at)
    values(e,c,'institucional','borrador',5,null,now());
  insert into public.edition_sessions(edition_id,starts_at,ends_at) values(e,'2027-01-04T22:00Z','2027-01-05T02:00Z');
  insert into public.edition_prices(edition_id,price_type,base_amount) values(e,'publico',2300);
  review:=public.icic_course_deletion_review(c);
  if (review->>'can_delete')::boolean or (review->'relations'->>'editions')::int<>1
    or (review->'relations'->>'sessions')::int<>1 or (review->'relations'->>'prices')::int<>1
    then raise exception 'TEST: ignoró relaciones archivadas'; end if;
  begin
    perform public.icic_delete_course(c,revision,'ELIMINAR');
    raise exception 'TEST: borró tras aparecer una edición';
  exception when raise_exception then if sqlerrm<>'ICIC_COURSE_HAS_RELATIONS' then raise; end if; end;
  if not exists(select 1 from public.edition_sessions where edition_id=e) then raise exception 'TEST: borró hijos'; end if;
  delete from public.edition_sessions where edition_id=e;
  delete from public.edition_prices where edition_id=e;
  delete from public.course_editions where id=e;
  insert into public.people(id,full_name) values(person_id,'PRUEBA SQL persona conservada');
  insert into public.interests(id,person_id,course_id,type,source,status,archived_at) values(interest_id,person_id,c,'individual','otro','cerrado_sin_concretar',now());
  begin
    perform public.icic_delete_course(c,revision,'ELIMINAR');
    raise exception 'TEST: borró con interés archivado';
  exception when raise_exception then if sqlerrm<>'ICIC_COURSE_HAS_RELATIONS' then raise; end if; end;
  delete from public.interests where id=interest_id;
  -- Una FK no conocida por la revisión debe abortar el DELETE completo.
  create table public.icic_test_delete_future_fk(course_id uuid references public.courses(id));
  insert into public.icic_test_delete_future_fk values(c);
  begin
    perform public.icic_delete_course(c,revision,'ELIMINAR');
    raise exception 'TEST: ignoró FK nueva';
  exception when foreign_key_violation then null; end;
  if not exists(select 1 from public.courses where id=c) or exists(select 1 from public.audit_events where entity_id=c)
    then raise exception 'TEST: borrado parcial'; end if;
  drop table public.icic_test_delete_future_fk;
  perform public.icic_delete_course(c,revision,'ELIMINAR');
  if exists(select 1 from public.courses where id=c)
    or not exists(select 1 from public.courses where id=sibling)
    or not exists(select 1 from public.people where id=person_id)
    or not exists(select 1 from public.audit_events where entity_id=c and action='permanently_deleted')
    then raise exception 'TEST: no borró el curso exacto o afectó datos ajenos'; end if;
  begin
    perform public.icic_delete_course(c,revision,'ELIMINAR');
    raise exception 'TEST: aceptó repetición inexistente';
  exception when raise_exception then if sqlerrm<>'ICIC_COURSE_NOT_FOUND' then raise; end if; end;
end $$;
rollback;

