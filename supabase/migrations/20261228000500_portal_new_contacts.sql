-- Clientes nuevos del portal que el equipo aún no contacta.
begin;
alter table public.portal_interest_requests
  add column attended_at timestamptz,
  add column attended_by uuid references public.staff_profiles(id);
-- Lo recibido antes de este aviso ya se atendió.
update public.portal_interest_requests set attended_at=coalesce(resolved_at,now()) where state='registered';

-- Salen de la lista al marcarlos, al enviar o registrar un pago, al inscribirse o al cancelarse.
create function public.icic_portal_new_contacts()
returns table(request_id uuid,full_name text,email text,phone text,course text,folio text,interest_id uuid,order_id uuid,created_at timestamptz,total bigint)
language sql stable security invoker set search_path='' as $$
  select r.request_id,r.payload->>'full_name',nullif(r.payload->>'email',''),nullif(r.payload->>'phone_e164',''),
    c.title,r.folio,r.interest_id,r.order_id,r.created_at,count(*) over()
  from public.portal_interest_requests r
  join public.course_editions d on d.id=r.edition_id join public.courses c on c.id=d.course_id
  where r.state='registered' and r.attended_at is null and (r.order_id is null or (
    exists(select from public.enrollments e where e.order_id=r.order_id and e.status='preinscrita')
    and not exists(select from public.payments p where p.order_id=r.order_id and p.status<>'rechazado')))
  order by r.created_at,r.request_id limit 5;
$$;
create function public.icic_mark_contacted(p_request uuid,actor uuid)
returns void language plpgsql security invoker set search_path='' as $$
begin
  if not exists(select from public.staff_profiles where id=actor and role='admin' and active)
    then raise exception 'INVALID_ACTOR'; end if;
  update public.portal_interest_requests set attended_at=now(),attended_by=actor
    where request_id=p_request and state='registered' and attended_at is null;
end $$;
revoke all on function public.icic_portal_new_contacts(),public.icic_mark_contacted(uuid,uuid) from public,anon,authenticated;
grant execute on function public.icic_portal_new_contacts(),public.icic_mark_contacted(uuid,uuid) to service_role;
commit;
