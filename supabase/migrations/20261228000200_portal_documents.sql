-- Seguimiento por enlace firmado, archivos privados y revisión de pagos enviados por el cliente.
begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
  values('comprobantes','comprobantes',false,4194304,array['application/pdf','image/jpeg']);

create table public.portal_documents (
  id uuid primary key default gen_random_uuid(),
  request_id uuid references public.portal_interest_requests(request_id),
  order_id uuid references public.registration_orders(id),
  payment_id uuid references public.payments(id),
  kind text not null check (kind in ('comprobante','carta_fecap','constancia')),
  path text not null unique,
  file_name text not null check (length(file_name) between 1 and 160),
  mime_type text not null check (mime_type in ('application/pdf','image/jpeg')),
  size_bytes integer not null check (size_bytes between 1 and 4194304),
  uploaded_at timestamptz not null default now(),
  check (request_id is not null or order_id is not null),
  check (payment_id is null or (order_id is not null and kind<>'constancia'))
);
create index portal_documents_order on public.portal_documents(order_id,uploaded_at);
create index portal_documents_request on public.portal_documents(request_id);
-- El enlace se firma en el servidor con el id de la solicitud o de la orden. Un id aquí lo anula.
create table public.revoked_tracking_links (
  id uuid primary key,
  revoked_at timestamptz not null default now()
);
alter table public.portal_documents enable row level security;
alter table public.revoked_tracking_links enable row level security;
revoke all on public.portal_documents,public.revoked_tracking_links from public,anon,authenticated;
grant all on public.portal_documents,public.revoked_tracking_links to service_role;

create function public.icic_tracking(p_id uuid)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare
  r public.portal_interest_requests;
  o public.registration_orders;
  e public.enrollments;
  ed public.course_editions;
  last_payment public.payments;
  v_order uuid;
  v_type text;
  v_paid numeric:=0;
  result jsonb;
begin
  if exists(select from public.revoked_tracking_links where id=p_id) then return null; end if;
  select * into r from public.portal_interest_requests where request_id=p_id and registration is not null;
  if found then
    v_order:=r.order_id;
    if v_order is null and r.state<>'review' then return null; end if;
  else
    select id into v_order from public.registration_orders where id=p_id;
    if not found then return null; end if;
  end if;
  if v_order is not null then
    select * into strict o from public.registration_orders where id=v_order;
    if (select count(*) from public.enrollments where order_id=v_order)<>1 then return null; end if;
    select * into strict e from public.enrollments where order_id=v_order;
    select case when e.public_discount then 'publico' else price_type end into v_type
      from public.edition_prices where id=e.edition_price_id;
    select coalesce(sum(validated_amount),0) into v_paid from public.payments where order_id=v_order and status='validado';
    select * into last_payment from public.payments where order_id=v_order order by created_at desc,id limit 1;
  end if;
  select * into strict ed from public.course_editions where id=coalesce(o.edition_id,r.edition_id);
  if coalesce(ed.end_date,ed.start_date,(ed.period_month+interval '1 month')::date)+60
    <(now() at time zone 'America/Mexico_City')::date then return null; end if;
  result:=jsonb_build_object(
    'order_id',v_order,'request_id',r.request_id,
    'course',(select title from public.courses where id=ed.course_id),
    'edition',ed.label,'start_date',ed.start_date,
    'open',ed.archived_at is null and ed.status not in ('cancelada','reprogramada') and coalesce(e.status,'preinscrita')<>'cancelada',
    'status',coalesce(e.status,'preinscrita'),
    'folio',coalesce(e.folio,r.folio),
    'name',coalesce((select full_name from public.people where id=e.person_id),r.payload->>'full_name'),
    'total',case when v_order is null then (r.registration->>'expected')::numeric else e.quoted_total end,
    'paid',v_paid,
    'invoice',case when v_order is null then (r.registration->>'invoice')::boolean else coalesce(e.requires_invoice,false) end,
    'method',case when v_order is null then r.registration->>'method' else o.requested_method end,
    'price_type',case when v_order is null then r.registration->>'price_type' else v_type end,
    'reviewing',case when v_order is null then exists(select from public.portal_documents where request_id=p_id and kind<>'constancia')
      else exists(select from public.payments where order_id=v_order and status in ('pendiente','por_validar')) end,
    'rejected_method',case when last_payment.status='rechazado' then last_payment.method end,
    'rejection',case when last_payment.status='rechazado' then
      (select notes from public.payment_reviews where payment_id=last_payment.id order by reviewed_at desc limit 1) end,
    'has_tax_certificate',exists(select from public.portal_documents where kind='constancia'
      and ((v_order is not null and order_id=v_order) or request_id=r.request_id)));
  return result;
end $$;

-- Abre un pago por validar para los archivos de la orden que aún no lo tienen.
create function public.icic_open_payment_review(o_id uuid)
returns void language plpgsql security invoker set search_path='' as $$
declare
  doc public.portal_documents;
  balance numeric;
  v_payment uuid;
begin
  select * into doc from public.portal_documents
    where order_id=o_id and payment_id is null and kind<>'constancia' order by uploaded_at limit 1;
  if not found then return; end if;
  select total-paid into balance from public.icic_billing() where order_id=o_id and not reviewing;
  if balance is null or balance<=0 then return; end if;
  insert into public.payments(order_id,method,reported_amount,status)
    values(o_id,case doc.kind when 'carta_fecap' then 'fecap' else 'transferencia' end,balance,'por_validar')
    returning id into v_payment;
  update public.portal_documents set payment_id=v_payment
    where order_id=o_id and payment_id is null and kind=doc.kind;
end $$;

-- Archivos recibidos antes de que el personal confirmara la identidad.
create function public.icic_attach_request_documents() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  update public.portal_documents set order_id=new.order_id where request_id=new.request_id and order_id is null;
  perform public.icic_open_payment_review(new.order_id);
  return new;
end $$;
create trigger attach_request_documents after update of order_id on public.portal_interest_requests
for each row when (old.order_id is null and new.order_id is not null)
execute function public.icic_attach_request_documents();

create function public.icic_attach_document(p_id uuid,p_kind text,p_path text,p_name text,p_mime text,p_size integer)
returns void language plpgsql security invoker set search_path='' as $$
declare
  t jsonb;
  v_order uuid;
  v_request uuid;
begin
  -- Mismo orden de bloqueo que los cobros: edición y después orden.
  perform 1 from public.course_editions where id=coalesce(
    (select edition_id from public.portal_interest_requests where request_id=p_id),
    (select edition_id from public.registration_orders where id=p_id)) for update;
  perform 1 from public.portal_interest_requests where request_id=p_id for update;
  t:=public.icic_tracking(p_id);
  if t is null then raise exception 'ICIC_LINK_INVALID'; end if;
  v_order:=(t->>'order_id')::uuid;
  v_request:=(t->>'request_id')::uuid;
  if v_order is not null then
    perform 1 from public.registration_orders where id=v_order for update;
    t:=public.icic_tracking(p_id);
  end if;
  if not (t->>'open')::boolean then raise exception 'ICIC_CLOSED'; end if;
  if (select count(*) from public.portal_documents where order_id=v_order or request_id=v_request)>=20
    then raise exception 'ICIC_TOO_MANY_FILES'; end if;
  if p_kind='constancia' then
    if not (t->>'invoice')::boolean then raise exception 'ICIC_NOT_EXPECTED'; end if;
  else
    if (t->>'reviewing')::boolean then raise exception 'ICIC_IN_REVIEW'; end if;
    if t->>'total' is null or (t->>'total')::numeric<=(t->>'paid')::numeric
      or (p_kind='carta_fecap' and t->>'method' is distinct from 'fecap') then raise exception 'ICIC_NOT_EXPECTED'; end if;
  end if;
  insert into public.portal_documents(request_id,order_id,kind,path,file_name,mime_type,size_bytes)
    values(v_request,v_order,p_kind,p_path,p_name,p_mime,p_size);
  if v_order is not null and p_kind<>'constancia' then perform public.icic_open_payment_review(v_order); end if;
end $$;

-- Aprobar reutiliza icic_record_payment: saldo, referencia, cupo e inscripción siguen una sola regla.
create function public.icic_review_payment(p_payment uuid,actor uuid,approve boolean,ref_in text,amount_in numeric,expected_balance numeric,reason text)
returns numeric language plpgsql security invoker set search_path='' as $$
declare
  pay public.payments;
  docs uuid[];
  remaining numeric;
begin
  if approve is null or not exists(select from public.staff_profiles where id=actor and role='admin' and active)
    then raise exception 'INVALID_PAYMENT'; end if;
  perform 1 from public.course_editions d join public.registration_orders o on o.edition_id=d.id
    join public.payments a on a.order_id=o.id where a.id=p_payment for update of d;
  perform 1 from public.registration_orders o where id=(select order_id from public.payments where id=p_payment) for update;
  select * into pay from public.payments where id=p_payment for update;
  if not found or pay.status not in ('pendiente','por_validar') then raise exception 'ALREADY_REVIEWED'; end if;
  if not approve then
    if nullif(btrim(reason),'') is null or length(reason)>300 then raise exception 'REASON_REQUIRED'; end if;
    update public.payments set status='rechazado' where id=p_payment;
    insert into public.payment_reviews(payment_id,reviewer_id,result,notes) values(p_payment,actor,'rechazado',btrim(reason));
    return null;
  end if;
  select array_agg(id) into docs from public.portal_documents where payment_id=p_payment;
  update public.portal_documents set payment_id=null where payment_id=p_payment;
  delete from public.payments where id=p_payment;
  remaining:=public.icic_record_payment(pay.order_id,actor,pay.method,ref_in,amount_in,expected_balance);
  update public.portal_documents set payment_id=(select id from public.payments where order_id=pay.order_id
      and status='validado' and lower(btrim(external_reference))=lower(btrim(ref_in))) where id=any(docs);
  return remaining;
end $$;
revoke all on function public.icic_tracking(uuid),public.icic_open_payment_review(uuid),public.icic_attach_request_documents(),
  public.icic_attach_document(uuid,text,text,text,text,integer),
  public.icic_review_payment(uuid,uuid,boolean,text,numeric,numeric,text) from public,anon,authenticated;
grant execute on function public.icic_tracking(uuid),public.icic_open_payment_review(uuid),
  public.icic_attach_document(uuid,text,text,text,text,integer),
  public.icic_review_payment(uuid,uuid,boolean,text,numeric,numeric,text) to service_role;
commit;
