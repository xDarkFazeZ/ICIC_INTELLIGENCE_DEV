begin;
-- Activo uses the existing approved status. Visibility remains independent.
create or replace function public.icic_save_edition(p_id uuid,p_revision integer,p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  current_row public.course_editions%rowtype;
  v_course uuid:=nullif(p_payload->>'course_id','')::uuid;
  v_period date:=public.icic_parse_period(p_payload->>'period_month');
  v_start date:=nullif(p_payload->>'start_date','')::date;
  v_end date:=nullif(p_payload->>'end_date','')::date;
  v_label text:=btrim(p_payload->>'label');
  v_status text:=p_payload->>'status';
  v_min integer:=(p_payload->>'min_participants')::integer;
  v_base numeric:=nullif(p_payload->>'public_base','')::numeric;
  v_tax numeric:=coalesce(nullif(p_payload->>'public_tax','')::numeric,0);
begin
  if p_id is null or p_revision is null or p_revision<0 or p_payload is null
    or v_period is null or v_course is null or coalesce(length(v_label),0) not between 3 and 120
    or v_status is null or v_status not in ('borrador','aprobada','finalizada','cancelada')
    or coalesce(p_payload->>'origin','') not in ('institucional','demanda')
    or coalesce(p_payload->>'modality','') not in ('','presencial','virtual','hibrida')
    or v_min is null or v_min not between 1 and 10000
    or length(p_payload->>'location')>300 or length(p_payload->>'syllabus')>12000 or length(p_payload->>'notes')>2000
    or (v_start is not null and date_trunc('month',v_start)::date<>v_period)
    or (v_end is not null and v_start is null) or v_end<v_start
    or v_base<0 or v_base>9999999999.99 or v_tax<0 or v_tax>9999999999.99
    or (v_base is null and v_tax<>0) then raise exception 'ICIC_INVALID_EDITION'; end if;
  if v_status='finalizada' and (v_start is null or v_end is null
    or v_end>(now() at time zone 'America/Mexico_City')::date) then raise exception 'ICIC_EDITION_NOT_FINISHED'; end if;
  if not exists(select 1 from public.courses where id=v_course) then raise exception 'ICIC_COURSE_NOT_FOUND'; end if;
  perform pg_advisory_xact_lock(hashtextextended('edition:'||p_id::text,0));
  select * into current_row from public.course_editions where id=p_id for update;
  if found then
    if p_revision=0 then
      if current_row.creation_payload=p_payload then return p_id; end if;
      raise exception 'ICIC_REQUEST_CHANGED';
    end if;
    if current_row.revision<>p_revision then raise exception 'ICIC_EDITION_CONFLICT'; end if;
    if current_row.status not in ('borrador','aprobada','finalizada','cancelada') then raise exception 'ICIC_EDITION_WORKFLOW_REQUIRED'; end if;
    if current_row.course_id<>v_course then raise exception 'ICIC_EDITION_COURSE_IMMUTABLE'; end if;
    if current_row.period_month is distinct from v_period and
      (exists(select 1 from public.interests where edition_id=p_id)
       or exists(select 1 from public.enrollments where edition_id=p_id)) then raise exception 'ICIC_EDITION_PERIOD_IN_USE'; end if;
    if v_status='cancelada' and current_row.status<>'cancelada' and exists(
      select 1 from public.enrollments where edition_id=p_id and status in ('preinscrita','confirmada')) then
      raise exception 'ICIC_EDITION_HAS_ENROLLMENTS'; end if;
  elsif p_revision<>0 then raise exception 'ICIC_EDITION_NOT_FOUND';
  end if;
  if p_revision=0 then
    insert into public.course_editions(id,course_id,label,period_month,origin,status,start_date,end_date,
      modality,location,syllabus,min_participants,capacity,notes,creation_payload)
    values(p_id,v_course,v_label,v_period,p_payload->>'origin',v_status,v_start,v_end,
      nullif(p_payload->>'modality',''),nullif(btrim(p_payload->>'location'),''),nullif(btrim(p_payload->>'syllabus'),''),
      v_min,null,nullif(btrim(p_payload->>'notes'),''),p_payload);
  else
    update public.course_editions set label=v_label,period_month=v_period,origin=p_payload->>'origin',
      status=v_status,start_date=v_start,end_date=v_end,modality=nullif(p_payload->>'modality',''),
      location=nullif(btrim(p_payload->>'location'),''),syllabus=nullif(btrim(p_payload->>'syllabus'),''),
      min_participants=v_min,capacity=null,notes=nullif(btrim(p_payload->>'notes'),''),revision=revision+1
    where id=p_id;
  end if;
  if v_base is null then
    if exists(select 1 from public.enrollments e join public.edition_prices ep on ep.id=e.edition_price_id
      where ep.edition_id=p_id and ep.price_type='publico') then raise exception 'ICIC_EDITION_PRICE_IN_USE'; end if;
    delete from public.edition_prices where edition_id=p_id and price_type='publico';
  else
    insert into public.edition_prices(edition_id,price_type,base_amount,tax_amount,currency)
    values(p_id,'publico',v_base,v_tax,'MXN') on conflict(edition_id,price_type)
      do update set base_amount=excluded.base_amount,tax_amount=excluded.tax_amount,tax_mode='fixed',invoice_tax_rate=0;
  end if;
  return p_id;
end;
$$;
create or replace function public.icic_set_interest_period(p_interest_id uuid,p_period text,p_edition_id uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_interest public.interests%rowtype; v_period date:=public.icic_parse_period(p_period); v_edition public.course_editions%rowtype;
begin
  select * into v_interest from public.interests where archived_at is null and id=p_interest_id and type='individual';
  if not found then raise exception 'ICIC_INTEREST_NOT_FOUND'; end if;
  -- Todas las asignaciones bloquean primero edición y después persona.
  if p_edition_id is not null then
    perform pg_advisory_xact_lock(hashtextextended('edition:'||p_edition_id::text,0));
    select * into v_edition from public.course_editions where archived_at is null and id=p_edition_id for update;
    if not found or v_edition.course_id is distinct from v_interest.course_id
      or v_edition.period_month is distinct from v_period or v_period is null
      or v_edition.status not in ('borrador','aprobada') then raise exception 'ICIC_INTEREST_EDITION_MISMATCH'; end if;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('person:'||v_interest.person_id::text,0));
  select * into v_interest from public.interests where archived_at is null and id=p_interest_id for update;
  if v_interest.period_month is not distinct from v_period and v_interest.edition_id is not distinct from p_edition_id then return; end if;
  if v_interest.status not in ('registrado','espera_oferta','oferta_enviada','inscripcion_pendiente')
    or not public.icic_interest_is_pending(v_interest) then raise exception 'ICIC_INTEREST_NOT_PENDING'; end if;
  if exists(select 1 from public.interests i where i.id<>p_interest_id and i.person_id=v_interest.person_id
    and i.type='individual' and i.period_month is not distinct from v_period
    and i.status in ('registrado','espera_oferta','oferta_enviada','inscripcion_pendiente')
    and ((v_interest.course_id is not null and i.course_id=v_interest.course_id)
      or (v_interest.course_id is null and public.icic_normalize_topic(i.requested_topic)=public.icic_normalize_topic(v_interest.requested_topic)))) then
    raise exception 'ICIC_DUPLICATE_PERIOD'; end if;
  update public.interests set period_month=v_period,edition_id=p_edition_id where id=p_interest_id;
  insert into public.interest_events(interest_id,event_type,notes)
  values(p_interest_id,'periodo_actualizado',concat('Periodo: ',coalesce(v_period::text,'Sin periodo'),
    '; edición: ',coalesce(v_edition.label,'Sin edición asignada')));
end;
$$;
-- Keep the public category distinct from the affiliate price used for this order.
alter table public.enrollments add column public_discount boolean not null default false;
create function public.icic_validate_discount() returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if new.public_discount and not exists(select from public.edition_prices t
    where t.id=new.edition_price_id and t.edition_id=new.edition_id and t.price_type='afiliado'
      and t.tax_mode='fixed' and t.tax_amount=0 and t.base_amount=new.quoted_total)
    then raise exception 'INVALID_DISCOUNT'; end if;
  return new;
end $$;
revoke execute on function public.icic_validate_discount() from public,anon,authenticated;
create trigger check_public_discount before insert or update of edition_price_id,quoted_total,public_discount
on public.enrollments for each row execute function public.icic_validate_discount();

create function public.icic_choose_price(i_id uuid,o_id uuid,price_id uuid,invoice boolean,expected numeric,public_discount boolean)
returns uuid language plpgsql security invoker set search_path='' as $$
declare target uuid;
begin
  if (i_id is null)=(o_id is null) then raise exception 'INVALID_TARGET'; end if;
  if o_id is null then
    target:=public.icic_pre_register(i_id,price_id,invoice,expected);
  else
    perform public.icic_set_registration_price(o_id,price_id,invoice,expected);
    target:=o_id;
  end if;
  update public.enrollments set public_discount=$6 where order_id=target;
  return target;
end $$;
revoke execute on function public.icic_choose_price(uuid,uuid,uuid,boolean,numeric,boolean) from public,anon,authenticated;
grant execute on function public.icic_choose_price(uuid,uuid,uuid,boolean,numeric,boolean) to service_role;
create or replace function public.icic_capture_registration(p_request_id uuid,p_payload jsonb)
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
    update public.enrollments set public_discount=coalesce((p_payload->>'public_discount')::boolean,false) where order_id=oid_new;
  end if;
  return result || jsonb_build_object('order_id',oid_new);
end $$;
create or replace function public.icic_edit_registration(record_id uuid, changes jsonb)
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
    update public.enrollments set public_discount=coalesce((changes->>'public_discount')::boolean,false),quoted_total=amount,requires_invoice=invoice,edition_price_id=t.id where id=r.id;
  end if;
  update public.people set full_name=new_name,email=mail,phone_e164=phone,
    profession=nullif(trim(changes->>'profession'),''),employment=nullif(changes->>'employment',''),
    cmic_affiliated=affiliated where id=r.person_id;
end $$;
create or replace function public.icic_registration_list()
returns table(order_id uuid, course text, edition text, participants text, total numeric, paid numeric,
 reviewing boolean, edition_id uuid, price_type text, requires_invoice boolean)
language sql stable security invoker set search_path='' as $$
  select b.*,o.edition_id,case when e.public_discount then 'publico_afiliado' else p.price_type end,e.requires_invoice
  from public.icic_billing() b join public.registration_orders o on o.id=b.order_id
  left join public.enrollments e on e.order_id=o.id and e.status in ('preinscrita','confirmada')
    and not exists(select from public.enrollments other where other.order_id=o.id and other.id<>e.id and other.status in ('preinscrita','confirmada'))
  left join public.edition_prices p on p.id=e.edition_price_id
  order by o.created_at desc,o.id;
$$;
create or replace view public.icic_directory with (security_invoker=true) as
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
  d.label as edition,case when discount.public_discount then 'publico_afiliado' else t.price_type end as price_type,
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
left join public.enrollments discount on discount.id=r.id and r.order_id is not null
left join public.edition_prices t on t.id=r.edition_price_id
where p.archived_at is null and c.archived_at is null;

commit;
