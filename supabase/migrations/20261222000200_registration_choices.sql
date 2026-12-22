begin;
alter table public.enrollments
  add column requires_invoice boolean,
  alter column quoted_total drop not null,
  add constraint enrollment_unpriced_only_pre_registered check (
    quoted_total is not null or (edition_price_id is null and requires_invoice is null and status in ('preinscrita','cancelada'))
  );

create or replace function public.icic_billing()
returns table(order_id uuid, course text, edition text, participants text, total numeric, paid numeric, reviewing boolean)
language sql stable security invoker set search_path='' as $$
  select o.id,c.title,concat_ws(' · ',d.label,to_char(d.period_month,'YYYY-MM')),
    string_agg(concat_ws(' · ',p.full_name,e.folio,e.status), E'\n' order by e.folio),
    case when count(*)=count(e.quoted_total) then sum(e.quoted_total) end,
    (select coalesce(sum(a.validated_amount),0) from public.payments a where a.order_id=o.id and a.status='validado'),
    exists(select from public.payments a where a.order_id=o.id and a.status in ('pendiente','por_validar'))
  from public.registration_orders o join public.enrollments e on e.order_id=o.id
  join public.people p on p.id=e.person_id join public.course_editions d on d.id=o.edition_id
  join public.courses c on c.id=d.course_id
  where e.status in ('preinscrita','confirmada') and d.archived_at is null and d.status<>'cancelada'
  group by o.id,c.title,d.label,d.period_month order by o.created_at desc,o.id;
$$;


create or replace function public.icic_pre_register(i_id uuid,price_id uuid,invoice boolean,expected numeric)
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
  if invoice is null or expected is distinct from amount then raise exception 'PRICE_CHANGED'; end if;
  insert into public.registration_orders(edition_id,contact_id,source) values(i.edition_id,i.person_id,i.source) returning id into oid_new;
  insert into public.enrollments(order_id,edition_id,person_id,interest_id,edition_price_id,quoted_total,requires_invoice)
    values(oid_new,i.edition_id,i.person_id,i.id,t.id,amount,invoice);
  update public.interests set status='inscripcion_pendiente' where id=i.id;
  return oid_new;
end $$;


create function public.icic_capture_registration(p_request_id uuid,p_payload jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  result jsonb;
  target uuid := (p_payload->>'edition_id')::uuid;
  iid uuid;
  oid_new uuid;
begin
  result := public.icic_capture_interest(p_request_id,p_payload);
  iid := (result->>'interest_id')::uuid;
  select id into oid_new from public.registration_orders where idempotency_key=p_request_id;
  if found then
    if not exists(select from public.enrollments where order_id=oid_new and interest_id=iid) then
      raise exception 'INVALID_REQUEST';
    end if;
  else
    update public.interests set edition_id=target where id=iid and (edition_id is null or edition_id=target);
    if not found then raise exception 'INVALID_EDITION'; end if;
    oid_new := public.icic_pre_register(iid,(p_payload->>'price_id')::uuid,
      (p_payload->>'invoice')::boolean,(p_payload->>'expected')::numeric);
    update public.registration_orders set idempotency_key=p_request_id where id=oid_new;
  end if;
  return result || jsonb_build_object('order_id',oid_new);
end $$;

create function public.icic_set_registration_price(o_id uuid,price_id uuid,invoice boolean,expected numeric)
returns void language plpgsql security invoker set search_path='' as $$
declare
  e public.enrollments;
  t public.edition_prices;
  amount numeric;
begin
  perform 1 from public.registration_orders where id=o_id for update;
  select * into strict e from public.enrollments where order_id=o_id for update;
  if e.status<>'preinscrita' or e.quoted_total is not null or invoice is null
    or exists(select from public.payments where order_id=o_id)
    or not exists(select from public.course_editions where id=e.edition_id and archived_at is null and status<>'cancelada')
    then raise exception 'INVALID_ORDER'; end if;
  select * into strict t from public.edition_prices where id=price_id and edition_id=e.edition_id
    and price_type in ('publico','afiliado','estudiante') for share;
  amount := t.base_amount + case when t.tax_mode='invoice_optional'
    then case when invoice then round(t.base_amount*t.invoice_tax_rate/100,2) else 0 end else t.tax_amount end;
  if expected is distinct from amount then raise exception 'PRICE_CHANGED'; end if;
  update public.enrollments set edition_price_id=t.id,quoted_total=amount,requires_invoice=invoice where id=e.id;
end $$;

create function public.icic_registration_list()
returns table(order_id uuid, course text, edition text, participants text, total numeric, paid numeric,
 reviewing boolean, edition_id uuid, price_type text, requires_invoice boolean)
language sql stable security invoker set search_path='' as $$
  select b.*,o.edition_id,p.price_type,e.requires_invoice
  from public.icic_billing() b join public.registration_orders o on o.id=b.order_id
  left join public.enrollments e on e.order_id=o.id and e.status in ('preinscrita','confirmada')
    and not exists(select from public.enrollments other where other.order_id=o.id and other.id<>e.id and other.status in ('preinscrita','confirmada'))
  left join public.edition_prices p on p.id=e.edition_price_id
  order by o.created_at desc,o.id;
$$;
revoke execute on function public.icic_registration_list(),public.icic_capture_registration(uuid,jsonb),
 public.icic_set_registration_price(uuid,uuid,boolean,numeric) from public,anon,authenticated;
grant execute on function public.icic_registration_list(),public.icic_capture_registration(uuid,jsonb),
 public.icic_set_registration_price(uuid,uuid,boolean,numeric) to service_role;
commit;
