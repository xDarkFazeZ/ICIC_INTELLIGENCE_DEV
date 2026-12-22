begin;
-- Lock in the same order as icic_settle. The displayed balance must still be current.
create function public.icic_record_payment(
  o_id uuid,actor uuid,method_in text,ref_in text,amount_in numeric,expected_balance numeric
) returns numeric language plpgsql security invoker set search_path='' as $$
declare
  grp public.course_editions;
  balance numeric;
  payment uuid;
  recorded_at timestamptz;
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
  if exists(select from public.payments where order_id=o_id and status='validado'
    and lower(trim(external_reference))=lower(trim(ref_in))) then raise exception 'DUPLICATE_REFERENCE'; end if;
  select total-paid into balance from public.icic_billing() where order_id=o_id and not reviewing;
  if balance is null or expected_balance is distinct from balance or balance<=0
    or amount_in is null or amount_in<=0 or amount_in>balance or amount_in<>round(amount_in,2)
    then raise exception 'INVALID_BALANCE'; end if;
  if amount_in=balance then
    perform public.icic_settle(o_id,actor,method_in,ref_in,amount_in);
    return 0;
  end if;
  if grp.capacity is not null and grp.capacity < (
    select count(*) from public.enrollments where edition_id=grp.id
      and (status='confirmada' or (order_id=o_id and status='preinscrita'))
  ) then raise exception 'GROUP_FULL'; end if;
  recorded_at:=clock_timestamp();
  insert into public.payments(order_id,method,reported_amount,validated_amount,status,external_reference,validated_by,validated_at)
    values(o_id,method_in,amount_in,amount_in,'validado',trim(ref_in),actor,recorded_at) returning id into payment;
  insert into public.payment_reviews(payment_id,reviewer_id,result,amount,reviewed_at)
    values(payment,actor,'validado',amount_in,recorded_at);
  return balance-amount_in;
end $$;

-- Only return payment history to the administrative server, grouped by order.
create function public.icic_payment_history(order_ids uuid[])
returns table(order_id uuid, entries jsonb)
language sql stable security invoker set search_path='' as $$
  select p.order_id,jsonb_agg(jsonb_build_object(
    'id',p.id,'amount',p.validated_amount,'method',p.method,
    'reference',p.external_reference,'date',p.validated_at
  ) order by p.validated_at desc,p.id)
  from public.payments p where p.order_id=any(order_ids) and p.status='validado'
  group by p.order_id;
$$;
revoke execute on function public.icic_record_payment(uuid,uuid,text,text,numeric,numeric),
  public.icic_payment_history(uuid[]) from public,anon,authenticated;
grant execute on function public.icic_record_payment(uuid,uuid,text,text,numeric,numeric),
  public.icic_payment_history(uuid[]) to service_role;
commit;
