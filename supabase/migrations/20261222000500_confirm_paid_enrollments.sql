begin;
-- Serialize settlements for one group before checking capacity. No historical backfill.
create or replace function public.icic_settle(o_id uuid,actor uuid,method_in text,ref_in text,expected numeric)
returns void language plpgsql security invoker set search_path='' as $$
declare
  grp public.course_editions;
  balance numeric;
  payment uuid;
  seats integer;
  settled_at timestamptz;
begin
  if not exists(select from public.staff_profiles where id=actor and role='admin' and active)
    or method_in is null or method_in not in ('transferencia','efectivo','fecap')
    or nullif(trim(ref_in),'') is null or length(ref_in)>120
    then raise exception 'INVALID_PAYMENT'; end if;

  select d.* into strict grp from public.course_editions d
    join public.registration_orders o on o.edition_id=d.id where o.id=o_id for update of d;
  if grp.archived_at is not null or grp.status in ('cancelada','reprogramada')
    then raise exception 'GROUP_CLOSED'; end if;
  perform 1 from public.registration_orders where id=o_id and edition_id=grp.id for update;
  if not found then raise exception 'INVALID_ORDER'; end if;
  perform 1 from public.enrollments where order_id=o_id for update;
  perform 1 from public.payments where order_id=o_id for update;
  select total-paid into balance from public.icic_billing() where order_id=o_id and not reviewing;
  if balance is null or balance<=0 or expected is distinct from balance
    then raise exception 'INVALID_BALANCE'; end if;

  select count(*) into seats from public.enrollments where order_id=o_id and status='preinscrita';
  if seats>0 and grp.capacity is not null and seats + (
    select count(*) from public.enrollments where edition_id=grp.id and status='confirmada'
  ) > grp.capacity then raise exception 'GROUP_FULL'; end if;

  settled_at:=clock_timestamp();
  insert into public.payments(order_id,method,reported_amount,validated_amount,status,external_reference,validated_by,validated_at)
    values(o_id,method_in,balance,balance,'validado',trim(ref_in),actor,settled_at) returning id into payment;
  insert into public.payment_reviews(payment_id,reviewer_id,result,amount,reviewed_at)
    values(payment,actor,'validado',balance,settled_at);

  with enrolled as (
    update public.enrollments set status='confirmada',confirmed_at=settled_at
    where order_id=o_id and edition_id=grp.id and status='preinscrita'
    returning interest_id,person_id,folio
  ), linked as (
    update public.interests i set status='confirmado'
    from enrolled e where i.id=e.interest_id and i.person_id=e.person_id and i.edition_id=grp.id
      and i.type='individual' and i.archived_at is null
      and i.status in ('registrado','espera_oferta','oferta_enviada','inscripcion_pendiente')
    returning i.id,e.folio
  )
  insert into public.interest_events(interest_id,staff_id,event_type,notes,occurred_at)
    select id,actor,'inscripcion_por_pago','Pago validado e inscripción confirmada · '||folio,settled_at from linked;
end $$;
revoke execute on function public.icic_settle(uuid,uuid,text,text,numeric) from public,anon,authenticated;
grant execute on function public.icic_settle(uuid,uuid,text,text,numeric) to service_role;
commit;
