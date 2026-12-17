-- Borrado definitivo solo de ediciones en borrador sin relaciones de negocio.
-- Sesiones y tarifas son hijas propias; se quitan dentro de la misma transacción.
begin;

create function public.icic_edition_deletion_review(p_edition_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  e public.course_editions%rowtype;
  relations jsonb;
begin
  select * into e
  from public.course_editions
  where id=p_edition_id and archived_at is null;
  if not found then raise exception 'ICIC_EDITION_NOT_FOUND'; end if;

  relations := jsonb_build_object(
    'previous_editions', (select count(*) from public.course_editions where previous_edition_id=e.id),
    'interests', (select count(*) from public.interests where edition_id=e.id),
    'offers', (select count(*) from public.interest_offers where edition_id=e.id),
    'orders', (select count(*) from public.registration_orders where edition_id=e.id),
    'enrollments', (select count(*) from public.enrollments where edition_id=e.id),
    'payments', (select count(*) from public.payments p join public.registration_orders o on o.id=p.order_id where o.edition_id=e.id),
    'portal_requests', (select count(*) from public.portal_interest_requests where edition_id=e.id),
    'attendance', (select count(*) from public.session_attendance where edition_id=e.id),
    'history', (select count(*) from public.audit_events where entity_id=e.id)
  );
  return jsonb_build_object(
    'edition', jsonb_build_object(
      'id',e.id,
      'course_id',e.course_id,
      'course_title',(select title from public.courses where id=e.course_id),
      'label',e.label,
      'status',e.status,
      'period_month',e.period_month,
      'start_date',e.start_date,
      'end_date',e.end_date
    ),
    'revision',md5(to_jsonb(e)::text),
    'children',jsonb_build_object(
      'sessions',(select count(*) from public.edition_sessions where edition_id=e.id),
      'prices',(select count(*) from public.edition_prices where edition_id=e.id)
    ),
    'relations',relations,
    'can_delete',e.status='borrador'
      and not exists(select 1 from jsonb_each_text(relations) r where r.value::bigint>0)
  );
end;
$$;

create function public.icic_delete_edition(
  p_edition_id uuid,
  p_revision text,
  p_confirmation text
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  e public.course_editions%rowtype;
  review jsonb;
begin
  if p_edition_id is null or p_revision is null or p_revision !~ '^[a-f0-9]{32}$'
    or p_confirmation is distinct from 'ELIMINAR' then
    raise exception 'ICIC_EDITION_DELETE_CONFIRMATION_REQUIRED';
  end if;

  -- Serializa inserciones que referencian la edición mientras se revisa y borra.
  select * into e
  from public.course_editions
  where id=p_edition_id and archived_at is null
  for update;
  if not found then raise exception 'ICIC_EDITION_NOT_FOUND'; end if;
  if e.status<>'borrador' then raise exception 'ICIC_EDITION_DELETE_STATUS_BLOCKED'; end if;
  if md5(to_jsonb(e)::text)<>p_revision then
    raise exception 'ICIC_EDITION_DELETE_CONFLICT';
  end if;

  review := public.icic_edition_deletion_review(p_edition_id);
  if not (review->>'can_delete')::boolean then
    raise exception 'ICIC_EDITION_HAS_RELATIONS';
  end if;

  -- No CASCADE: todas las relaciones de negocio deben estar ausentes.
  delete from public.edition_sessions where edition_id=e.id;
  delete from public.edition_prices where edition_id=e.id;
  delete from public.course_editions where id=e.id;
  insert into public.audit_events(entity_type,entity_id,action,details)
    values(
      'course_edition',
      e.id,
      'permanently_deleted',
      jsonb_build_object(
        'course_id',e.course_id,
        'label',e.label,
        'period_month',e.period_month,
        'status',e.status
      )
    );
  return e.id;
end;
$$;

revoke all on function public.icic_edition_deletion_review(uuid) from public,anon,authenticated;
revoke all on function public.icic_delete_edition(uuid,text,text) from public,anon,authenticated;
grant execute on function public.icic_edition_deletion_review(uuid) to service_role;
grant execute on function public.icic_delete_edition(uuid,text,text) to service_role;
notify pgrst, 'reload schema';
commit;
