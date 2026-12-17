-- Borrado definitivo exclusivamente de cursos sin relaciones. No hay CASCADE.
begin;
create function public.icic_course_deletion_review(p_course_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare c public.courses%rowtype; relations jsonb;
begin
  select * into c from public.courses where id=p_course_id and archived_at is null;
  if not found then raise exception 'ICIC_COURSE_NOT_FOUND'; end if;
  relations := jsonb_build_object(
    'editions', (select count(*) from public.course_editions where course_id=c.id),
    'sessions', (select count(*) from public.edition_sessions s join public.course_editions e on e.id=s.edition_id where e.course_id=c.id),
    'prices', (select count(*) from public.edition_prices p join public.course_editions e on e.id=p.edition_id where e.course_id=c.id),
    'interests', (select count(*) from public.interests where course_id=c.id),
    'offers', (select count(*) from public.interest_offers o join public.course_editions e on e.id=o.edition_id where e.course_id=c.id),
    'orders', (select count(*) from public.registration_orders o join public.course_editions e on e.id=o.edition_id where e.course_id=c.id),
    'enrollments', (select count(*) from public.enrollments n join public.course_editions e on e.id=n.edition_id where e.course_id=c.id),
    'payments', (select count(*) from public.payments p join public.registration_orders o on o.id=p.order_id join public.course_editions e on e.id=o.edition_id where e.course_id=c.id),
    'portal_requests', (select count(*) from public.portal_interest_requests p join public.course_editions e on e.id=p.edition_id where e.course_id=c.id),
    'history', (select count(*) from public.audit_events where entity_id=c.id)
  );
  return jsonb_build_object(
    'course', jsonb_build_object('id',c.id,'title',c.title,'slug',c.slug,'created_at',c.created_at,'active',c.active),
    'revision', md5(to_jsonb(c)::text),
    'relations', relations,
    'can_delete', not exists(select 1 from jsonb_each_text(relations) r where r.value::bigint>0)
  );
end;
$$;

create function public.icic_delete_course(p_course_id uuid,p_revision text,p_confirmation text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare c public.courses%rowtype; review jsonb;
begin
  if p_course_id is null or p_revision is null or p_revision !~ '^[a-f0-9]{32}$'
    or p_confirmation is distinct from 'ELIMINAR' then
    raise exception 'ICIC_DELETE_CONFIRMATION_REQUIRED';
  end if;
  -- FOR UPDATE impide insertar nuevas FK hacia este curso durante la comprobación/borrado.
  select * into c from public.courses where id=p_course_id and archived_at is null for update;
  if not found then raise exception 'ICIC_COURSE_NOT_FOUND'; end if;
  if md5(to_jsonb(c)::text)<>p_revision then raise exception 'ICIC_DELETE_CONFLICT'; end if;
  review := public.icic_course_deletion_review(p_course_id);
  if not (review->>'can_delete')::boolean then raise exception 'ICIC_COURSE_HAS_RELATIONS'; end if;
  -- Las FK son una segunda defensa ante relaciones actuales o futuras; nunca se borran hijos.
  delete from public.courses where id=p_course_id;
  insert into public.audit_events(entity_type,entity_id,action,details)
    values('course',p_course_id,'permanently_deleted',jsonb_build_object('slug',c.slug,'created_at',c.created_at));
  return p_course_id;
end;
$$;
revoke all on function public.icic_course_deletion_review(uuid) from public,anon,authenticated;
revoke all on function public.icic_delete_course(uuid,text,text) from public,anon,authenticated;
grant execute on function public.icic_course_deletion_review(uuid) to service_role;
grant execute on function public.icic_delete_course(uuid,text,text) to service_role;
commit;

