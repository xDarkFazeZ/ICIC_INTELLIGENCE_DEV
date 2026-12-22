begin;
alter table public.people add column cmic_affiliated boolean;

-- One row per active enrollment or outstanding individual enquiry.
create view public.icic_directory with (security_invoker=true) as
with records as (
  select e.id,e.person_id,e.interest_id,e.order_id,e.edition_id,e.folio,e.status,
    e.quoted_total,e.requires_invoice,e.edition_price_id,d.period_month,d.course_id,
    null::text as requested_topic,e.created_at,e.xmin::text as revision
  from public.enrollments e join public.course_editions d on d.id=e.edition_id
  where e.status in ('preinscrita','confirmada') and d.archived_at is null and d.status<>'cancelada'
  union all
  select i.id,i.person_id,i.id,null,i.edition_id,null,'interesada',
    null,null,null,i.period_month,i.course_id,i.requested_topic,i.created_at,i.xmin::text
  from public.interests i where public.icic_interest_is_pending(i)
    and not exists(select from public.enrollments a where a.interest_id=i.id and a.status in ('preinscrita','confirmada'))
)
select r.*,p.full_name,p.email,p.phone_e164,p.profession,p.employment,p.cmic_affiliated,
  p.xmin::text as person_revision,coalesce(c.title,r.requested_topic,'Sin curso') as course,
  d.label as edition,t.price_type,
  case when r.order_id is not null then
    (select coalesce(sum(a.validated_amount),0) from public.payments a where a.order_id=r.order_id and a.status='validado')
  end as paid,
  exists(select from public.enrollments a where a.order_id=r.order_id and a.id<>r.id) as grouped,
  r.status='preinscrita' and not exists(select from public.payments a where a.order_id=r.order_id)
    and not exists(select from public.enrollments a where a.order_id=r.order_id and a.id<>r.id)
    and not exists(select from public.registration_orders o where o.id=r.order_id and o.company_id is not null)
    as can_quote
from records r join public.people p on p.id=r.person_id
left join public.courses c on c.id=r.course_id
left join public.course_editions d on d.id=r.edition_id
left join public.edition_prices t on t.id=r.edition_price_id
where p.archived_at is null and c.archived_at is null;
revoke all on public.icic_directory from public,anon,authenticated;
grant select on public.icic_directory to service_role;

create function public.icic_edit_registration(record_id uuid, changes jsonb)
returns void language plpgsql security invoker set search_path='' as $$
declare
  r public.icic_directory;
  t public.edition_prices;
  amount numeric;
  invoice boolean:=(changes->>'invoice')::boolean;
  affiliated boolean:=(changes->>'affiliated')::boolean;
  new_name text:=trim(changes->>'name');
  mail text:=nullif(lower(trim(changes->>'email')),'');
  phone text:=nullif(trim(changes->>'phone'),'');
  contact text;
begin
  select * into strict r from public.icic_directory where id=record_id;
  if new_name is null or length(new_name) not between 3 and 160
     or (mail is null and phone is null and (r.email is not null or r.phone_e164 is not null))
     or length(mail)>254 or mail !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
     or phone !~ '^\+[1-9][0-9]{7,14}$' or length(changes->>'profession')>120
    then raise exception 'INVALID_CONTACT'; end if;
  for contact in select x from unnest(array[mail,phone]) x where x is not null order by x loop
    perform pg_advisory_xact_lock(hashtextextended('contact:'||contact,0));
  end loop;
  perform 1 from public.people where id=r.person_id for update;
  if r.order_id is not null then
    perform 1 from public.registration_orders where id=r.order_id for update;
    perform 1 from public.enrollments where id=r.id for update;
  else
    perform 1 from public.interests where id=r.id for update;
  end if;
  select * into strict r from public.icic_directory where id=record_id;
  if r.person_revision is distinct from changes->>'person_revision'
    or r.revision is distinct from changes->>'revision' then raise exception 'STALE_RECORD'; end if;
  if exists(select from public.people q where q.id<>r.person_id and q.archived_at is null and
    ((mail is distinct from lower(r.email) and lower(q.email)=mail)
      or (phone is distinct from r.phone_e164 and q.phone_e164=phone)))
    then raise exception 'CONTACT_IN_USE'; end if;
  if changes->>'price_id' is not null then
    if not r.can_quote or invoice is null then raise exception 'QUOTE_LOCKED'; end if;
    select * into strict t from public.edition_prices
      where id=(changes->>'price_id')::uuid and edition_id=r.edition_id
      and price_type in ('publico','afiliado','estudiante') for share;
    amount:=t.base_amount+case when t.tax_mode='invoice_optional' then
      case when invoice then round(t.base_amount*t.invoice_tax_rate/100,2) else 0 end else t.tax_amount end;
    if amount is distinct from (changes->>'expected')::numeric then raise exception 'PRICE_CHANGED'; end if;
    update public.enrollments set quoted_total=amount,requires_invoice=invoice,edition_price_id=t.id where id=r.id;
  end if;
  update public.people set full_name=new_name,email=mail,phone_e164=phone,
    profession=nullif(trim(changes->>'profession'),''),employment=nullif(changes->>'employment',''),
    cmic_affiliated=affiliated where id=r.person_id;
end $$;
revoke execute on function public.icic_edit_registration(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.icic_edit_registration(uuid,jsonb) to service_role;
commit;
