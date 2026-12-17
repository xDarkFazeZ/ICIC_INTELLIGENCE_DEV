-- Pruebas de integración con ROLLBACK; elimina solo borradores sin historial de negocio.
begin;
do $$
declare
  c uuid:=gen_random_uuid();
  sibling uuid:=gen_random_uuid();
  e uuid:=gen_random_uuid();
  dependent uuid:=gen_random_uuid();
  person_id uuid:=gen_random_uuid();
  interest_id uuid:=gen_random_uuid();
  review jsonb;
  revision text;
begin
  if has_function_privilege('anon','public.icic_delete_edition(uuid,text,text)','execute')
    or has_function_privilege('authenticated','public.icic_delete_edition(uuid,text,text)','execute')
    or has_function_privilege('anon','public.icic_edition_deletion_review(uuid)','execute')
    or has_function_privilege('authenticated','public.icic_edition_deletion_review(uuid)','execute')
    or not has_function_privilege('service_role','public.icic_delete_edition(uuid,text,text)','execute')
    then raise exception 'TEST: permisos incorrectos'; end if;

  insert into public.courses(id,title,slug,active)
    values(c,'PRUEBA SQL edición','prueba-edition-delete-'||c,false),
          (sibling,'PRUEBA SQL edición hermana','prueba-edition-sibling-'||sibling,false);
  insert into public.course_editions(
    id,course_id,label,period_month,origin,status,min_participants,capacity
  ) values(e,c,'Grupo de prueba','2027-01-01','institucional','borrador',1,null);
  insert into public.edition_sessions(edition_id,starts_at,ends_at)
    values(e,'2027-01-11T16:00:00-06:00','2027-01-11T18:00:00-06:00'),
          (e,'2027-01-12T16:00:00-06:00','2027-01-12T18:00:00-06:00');
  insert into public.edition_prices(edition_id,price_type,base_amount)
    values(e,'publico',1200),(e,'afiliado',900);

  review:=public.icic_edition_deletion_review(e);
  revision:=review->>'revision';
  if not (review->>'can_delete')::boolean
    or (review->'children'->>'sessions')::int<>2
    or (review->'children'->>'prices')::int<>2
    or (review->'edition'->>'id')::uuid<>e
    then raise exception 'TEST: revisión no corresponde a la edición o a sus hijos'; end if;

  begin
    perform public.icic_delete_edition(e,revision,'no');
    raise exception 'TEST: eliminó sin confirmación';
  exception when raise_exception then
    if sqlerrm<>'ICIC_EDITION_DELETE_CONFIRMATION_REQUIRED' then raise; end if;
  end;

  update public.course_editions set notes='Cambio posterior a revisión' where id=e;
  begin
    perform public.icic_delete_edition(e,revision,'ELIMINAR');
    raise exception 'TEST: aceptó una revisión obsoleta';
  exception when raise_exception then
    if sqlerrm<>'ICIC_EDITION_DELETE_CONFLICT' then raise; end if;
  end;

  review:=public.icic_edition_deletion_review(e);
  revision:=review->>'revision';
  update public.course_editions set status='cancelada' where id=e;
  review:=public.icic_edition_deletion_review(e);
  if (review->>'can_delete')::boolean then
    raise exception 'TEST: habilitó borrar una edición cancelada';
  end if;
  begin
    perform public.icic_delete_edition(e,revision,'ELIMINAR');
    raise exception 'TEST: eliminó una edición cancelada';
  exception when raise_exception then
    if sqlerrm<>'ICIC_EDITION_DELETE_STATUS_BLOCKED' then raise; end if;
  end;
  update public.course_editions set status='borrador' where id=e;
  review:=public.icic_edition_deletion_review(e);
  revision:=review->>'revision';

  insert into public.course_editions(
    id,course_id,label,period_month,origin,status,min_participants,capacity,previous_edition_id
  ) values(dependent,c,'Edición dependiente','2027-01-01','institucional','borrador',1,null,e);
  review:=public.icic_edition_deletion_review(e);
  if (review->>'can_delete')::boolean
    or (review->'relations'->>'previous_editions')::int<>1
    then raise exception 'TEST: ignoró una edición que referencia la original'; end if;
  delete from public.course_editions where id=dependent;

  insert into public.people(id,full_name) values(person_id,'PRUEBA SQL persona conservada');
  insert into public.interests(
    id,person_id,course_id,edition_id,period_month,type,source,status,archived_at
  ) values(
    interest_id,person_id,c,e,'2027-01-01','individual','otro','cerrado_sin_concretar',now()
  );
  review:=public.icic_edition_deletion_review(e);
  if (review->>'can_delete')::boolean
    or (review->'relations'->>'interests')::int<>1
    then raise exception 'TEST: ignoró un interés archivado'; end if;
  delete from public.interests where id=interest_id;

  insert into public.audit_events(entity_type,entity_id,action)
    values('course_edition',e,'test');
  review:=public.icic_edition_deletion_review(e);
  if (review->>'can_delete')::boolean
    or (review->'relations'->>'history')::int<>1
    then raise exception 'TEST: ignoró el historial'; end if;
  delete from public.audit_events where entity_id=e;

  -- Una FK futura no conocida por la revisión debe abortar toda la operación.
  create table public.icic_test_edition_delete_future_fk(edition_id uuid references public.course_editions(id));
  insert into public.icic_test_edition_delete_future_fk values(e);
  begin
    perform public.icic_delete_edition(e,revision,'ELIMINAR');
    raise exception 'TEST: ignoró una FK adicional';
  exception when foreign_key_violation then null;
  end;
  if not exists(select 1 from public.course_editions where id=e)
    or not exists(select 1 from public.edition_sessions where edition_id=e)
    or not exists(select 1 from public.edition_prices where edition_id=e)
    then raise exception 'TEST: borrado parcial tras fallar una FK'; end if;
  drop table public.icic_test_edition_delete_future_fk;

  perform public.icic_delete_edition(e,revision,'ELIMINAR');
  if exists(select 1 from public.course_editions where id=e)
    or exists(select 1 from public.edition_sessions where edition_id=e)
    or exists(select 1 from public.edition_prices where edition_id=e)
    or not exists(select 1 from public.courses where id=c)
    or not exists(select 1 from public.courses where id=sibling)
    or not exists(select 1 from public.people where id=person_id)
    or not exists(select 1 from public.audit_events where entity_id=e and action='permanently_deleted')
    then raise exception 'TEST: eliminó datos ajenos o no conservó la constancia'; end if;

  begin
    perform public.icic_delete_edition(e,revision,'ELIMINAR');
    raise exception 'TEST: aceptó una edición inexistente';
  exception when raise_exception then
    if sqlerrm<>'ICIC_EDITION_NOT_FOUND' then raise; end if;
  end;
end $$;
rollback;
