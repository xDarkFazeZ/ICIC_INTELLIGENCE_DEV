begin;
create function public.icic_billing()
returns table(order_id uuid, course text, edition text, participants text, total numeric, paid numeric, reviewing boolean)
language sql stable security invoker set search_path='' as $$
  select o.id,c.title,concat_ws(' · ',d.label,to_char(d.period_month,'YYYY-MM')),
    string_agg(concat_ws(' · ',p.full_name,e.folio,e.status), E'\n' order by e.folio),
    sum(e.quoted_total),
    (select coalesce(sum(a.validated_amount),0) from public.payments a where a.order_id=o.id and a.status='validado'),
    exists(select from public.payments a where a.order_id=o.id and a.status in ('pendiente','por_validar'))
  from public.registration_orders o join public.enrollments e on e.order_id=o.id
  join public.people p on p.id=e.person_id join public.course_editions d on d.id=o.edition_id
  join public.courses c on c.id=d.course_id
  where e.status in ('preinscrita','confirmada') and d.archived_at is null and d.status<>'cancelada'
  group by o.id,c.title,d.label,d.period_month order by o.created_at desc,o.id;
$$;

create function public.icic_pre_register(i_id uuid,price_id uuid,invoice boolean,expected numeric)
returns uuid language plpgsql security invoker set search_path='' as $$
declare
  i public.interests;
  t public.edition_prices;
  amount numeric;
  oid_new uuid;
begin
  select * into strict i from public.interests where id=i_id for update;
  perform 1 from public.course_editions d where d.id=i.edition_id and d.course_id=i.course_id
    and d.period_month=i.period_month and d.status in ('borrador','aprobada','publicada','en_curso')
    and d.archived_at is null for update;
  if not found or not public.icic_interest_is_pending(i) or i.company_id is not null
    or not exists(select from public.people where id=i.person_id and archived_at is null)
    then raise exception 'INVALID_INTEREST'; end if;
  select * into strict t from public.edition_prices where id=price_id and edition_id=i.edition_id
    and price_type in ('publico','afiliado','estudiante') for share;
  amount := t.base_amount + case when t.tax_mode='invoice_optional'
    then case when invoice then round(t.base_amount*t.invoice_tax_rate/100,2) else 0 end else t.tax_amount end;
  if expected is distinct from amount then raise exception 'PRICE_CHANGED'; end if;
  insert into public.registration_orders(edition_id,contact_id,source) values(i.edition_id,i.person_id,i.source) returning id into oid_new;
  insert into public.enrollments(order_id,edition_id,person_id,interest_id,edition_price_id,quoted_total)
    values(oid_new,i.edition_id,i.person_id,i.id,t.id,amount);
  return oid_new;
end $$;

create function public.icic_settle(o_id uuid,actor uuid,method_in text,ref_in text,expected numeric)
returns void language plpgsql security invoker set search_path='' as $$
declare
  balance numeric;
  payment uuid;
begin
  if not exists(select from public.staff_profiles where id=actor and role='admin' and active)
    or method_in not in ('transferencia','efectivo','fecap') or nullif(trim(ref_in),'') is null or length(ref_in)>120
    then raise exception 'INVALID_PAYMENT'; end if;
  perform 1 from public.registration_orders where id=o_id for update;
  perform 1 from public.enrollments where order_id=o_id for update;
  perform 1 from public.payments where order_id=o_id for update;
  select total-paid into strict balance from public.icic_billing() where order_id=o_id and not reviewing;
  if balance<=0 or expected is distinct from balance then raise exception 'INVALID_BALANCE'; end if;
  insert into public.payments(order_id,method,reported_amount,validated_amount,status,external_reference,validated_by,validated_at)
    values(o_id,method_in,balance,balance,'validado',trim(ref_in),actor,now()) returning id into payment;
  insert into public.payment_reviews(payment_id,reviewer_id,result,amount) values(payment,actor,'validado',balance);
end $$;
revoke execute on function public.icic_billing(), public.icic_pre_register(uuid,uuid,boolean,numeric),
  public.icic_settle(uuid,uuid,text,text,numeric) from public,anon,authenticated;
grant execute on function public.icic_billing(), public.icic_pre_register(uuid,uuid,boolean,numeric),
  public.icic_settle(uuid,uuid,text,text,numeric) to service_role;
commit;
