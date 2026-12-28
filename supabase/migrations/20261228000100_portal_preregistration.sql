-- Preinscripción desde el portal con folio, total y método. No reserva lugar ni registra pagos.
begin;
alter table public.registration_orders
  add column billing_name text check (length(billing_name)<=160),
  add column billing_rfc text check (billing_rfc ~ '^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$'),
  add column rate_verified_at timestamptz;

-- El folio se asigna al recibir la solicitud. Así la respuesta es igual aunque el contacto
-- coincida con otra persona y el personal deba revisar la identidad.
alter table public.portal_interest_requests
  add column folio text unique,
  add column registration jsonb,
  add column order_id uuid references public.registration_orders(id),
  add constraint portal_registration_folio check ((folio is null)=(registration is null));

-- Estudiante y público (también con precio de afiliado) usan la cuenta 'publico'.
create table public.payment_accounts (
  audience text primary key check (audience in ('publico','afiliado')),
  bank text not null check (length(btrim(bank)) between 2 and 80),
  holder text not null check (length(btrim(holder)) between 3 and 160),
  clabe text not null check (clabe ~ '^[0-9]{18}$'),
  updated_at timestamptz not null default now()
);
alter table public.payment_accounts enable row level security;
revoke all on public.payment_accounts from public,anon,authenticated;
grant all on public.payment_accounts to service_role;

create or replace function public.icic_finish_portal_interest(p_request_id uuid,p_person_id uuid default null,p_shared boolean default false)
returns void language plpgsql security definer set search_path='' as $$
declare
  r public.portal_interest_requests%rowtype;
  ed public.course_editions%rowtype;
  i public.interests%rowtype;
  held public.enrollments%rowtype;
  result jsonb;
  v_payload jsonb;
  v_order uuid;
  v_linked boolean;
begin
  select * into r from public.portal_interest_requests where request_id=p_request_id;
  if not found then raise exception 'ICIC_PORTAL_REQUEST_NOT_FOUND'; end if;
  select * into ed from public.course_editions where id=r.edition_id for update;
  perform pg_advisory_xact_lock(hashtextextended('capture:'||p_request_id::text,0));
  select * into r from public.portal_interest_requests where request_id=p_request_id for update;
  if r.state='registered' then return; end if;
  if r.state='archived' or ed.archived_at is not null or not ed.portal_interest_enabled or ed.visibility<>'publica'
    or ed.status not in ('borrador','aprobada','publicada')
    or not exists(select 1 from public.courses where id=ed.course_id and active and archived_at is null)
    then raise exception 'ICIC_PORTAL_UNAVAILABLE'; end if;
  -- Preserve the submitted identity; only staff may select an existing person.
  v_payload := jsonb_build_object('person_id',coalesce(p_person_id::text,''),
    'allow_shared_contact',p_shared,'course_id',ed.course_id,'period_month',ed.period_month::text,
    'full_name',r.payload->>'full_name','email',r.payload->>'email','phone_e164',r.payload->>'phone_e164',
    'profession','','employment','','requested_topic','','preferred_schedule','','preferred_level','',
    'source','portal','notes',concat_ws(E'\n','Solicitud desde el catálogo del cliente.',r.payload->>'notes'));
  result := public.icic_capture_interest(p_request_id,v_payload);
  select * into strict i from public.interests where id=(result->>'interest_id')::uuid for update;
  -- Assignment expresses preference only. It does not create an enrollment or reserve a seat.
  update public.interests set edition_id=ed.id where id=i.id and edition_id is null;
  insert into public.interest_events(interest_id,event_type,channel,notes)
    values(i.id,'preferencia_edicion','portal','Edición solicitada: '||ed.id::text);

  if r.registration is not null then
    select * into held from public.enrollments
      where edition_id=ed.id and person_id=i.person_id and status<>'cancelada' for update;
    if found then
      -- La persona ya estaba en el grupo: se conserva su orden y el folio nuevo queda en el historial.
      v_order := held.order_id;
      insert into public.interest_events(interest_id,event_type,channel,notes)
        values(i.id,'preinscripcion_repetida','portal','Folio '||r.folio||' corresponde a '||held.folio);
    else
      v_linked := public.icic_interest_is_pending(i);
      insert into public.registration_orders(edition_id,contact_id,requested_method,source,idempotency_key,billing_name,billing_rfc,rate_verified_at)
        values(ed.id,i.person_id,r.registration->>'method','portal',p_request_id,
          r.registration->>'billing_name',r.registration->>'billing_rfc',
          case when r.registration->>'price_type'='publico' then now() end)
        returning id into v_order;
      -- Se respeta el total mostrado al cliente, aunque la tarifa cambie durante la revisión.
      insert into public.enrollments(folio,order_id,edition_id,person_id,interest_id,edition_price_id,quoted_total,requires_invoice)
        values(r.folio,v_order,ed.id,i.person_id,case when v_linked then i.id end,
          (select id from public.edition_prices where id=(r.registration->>'price_id')::uuid and edition_id=ed.id),
          (r.registration->>'expected')::numeric,(r.registration->>'invoice')::boolean);
      if v_linked then
        update public.interests set status='inscripcion_pendiente',edition_id=ed.id where id=i.id;
      end if;
      insert into public.interest_events(interest_id,event_type,channel,notes)
        values(i.id,'preinscripcion_portal','portal','Preinscripción '||r.folio);
    end if;
  end if;

  update public.portal_interest_requests set state='registered',interest_id=i.id,order_id=v_order,resolved_at=now()
    where request_id=p_request_id;
end;
$$;

create function public.icic_capture_portal_registration(p_request_id uuid,p_edition_id uuid,p_payload jsonb,p_registration jsonb)
returns text language plpgsql security definer set search_path='' as $$
declare
  r public.portal_interest_requests%rowtype;
  ed public.course_editions%rowtype;
  t public.edition_prices%rowtype;
  amount numeric;
  v_invoice boolean;
  v_method text := p_registration->>'method';
  v_name text := p_registration->>'billing_name';
  v_rfc text := p_registration->>'billing_rfc';
  v_folio text;
begin
  if p_request_id is null or p_payload is null or jsonb_typeof(p_payload)<>'object'
    or p_registration is null or jsonb_typeof(p_registration)<>'object'
    or (p_payload - array['full_name','email','phone_e164','notes'])<>'{}'::jsonb
    or (p_registration - array['price_id','invoice','expected','method','billing_name','billing_rfc'])<>'{}'::jsonb
    or coalesce(length(btrim(p_payload->>'full_name')),0) not between 3 and 160
    or length(coalesce(p_payload->>'notes',''))>1800
    or (coalesce(p_payload->>'email','')='' and coalesce(p_payload->>'phone_e164','')='')
    or length(coalesce(p_payload->>'email',''))>254
    or (coalesce(p_payload->>'email','')<>'' and p_payload->>'email' !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
    or (coalesce(p_payload->>'phone_e164','')<>'' and p_payload->>'phone_e164' !~ '^\+[1-9][0-9]{7,14}$')
    or p_registration->>'price_id' is null or p_registration->>'invoice' is null or p_registration->>'expected' is null
    or (v_name is not null and length(btrim(v_name)) not between 3 and 160)
    or (v_rfc is not null and v_rfc !~ '^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$')
    then raise exception 'ICIC_INVALID_INPUT'; end if;
  v_invoice := (p_registration->>'invoice')::boolean;

  select * into ed from public.course_editions where id=p_edition_id for update;
  if not found then raise exception 'ICIC_PORTAL_UNAVAILABLE'; end if;
  perform pg_advisory_xact_lock(hashtextextended('capture:'||p_request_id::text,0));
  select * into r from public.portal_interest_requests where request_id=p_request_id;
  if found then
    if r.registration is null or r.payload<>p_payload or r.edition_id<>p_edition_id
      or (r.registration - 'price_type')<>p_registration then raise exception 'ICIC_REQUEST_CHANGED'; end if;
    return r.folio;
  end if;
  if ed.archived_at is not null or not ed.portal_interest_enabled or ed.visibility<>'publica' or ed.period_month is null
    or ed.status not in ('borrador','aprobada','publicada')
    or ed.start_date<(now() at time zone 'America/Mexico_City')::date
    or not exists(select 1 from public.courses where id=ed.course_id and active and archived_at is null)
    then raise exception 'ICIC_PORTAL_UNAVAILABLE'; end if;
  if ed.capacity<=(select count(*) from public.enrollments where edition_id=ed.id and status='confirmada')
    then raise exception 'ICIC_PORTAL_FULL'; end if;

  select * into t from public.edition_prices where id=(p_registration->>'price_id')::uuid and edition_id=ed.id
    and price_type in ('publico','afiliado','estudiante') for share;
  if not found then raise exception 'ICIC_PRICE_CHANGED'; end if;
  amount := t.base_amount + case when t.tax_mode='invoice_optional'
    then case when v_invoice then round(t.base_amount*t.invoice_tax_rate/100,2) else 0 end else t.tax_amount end;
  if amount is distinct from (p_registration->>'expected')::numeric then raise exception 'ICIC_PRICE_CHANGED'; end if;
  if amount=0 then
    if v_method is not null or v_invoice then raise exception 'ICIC_INVALID_INPUT'; end if;
  elsif v_method is null or v_method not in ('transferencia','efectivo','fecap')
    or (v_method='fecap' and (v_name is null or v_rfc is null)) then raise exception 'ICIC_INVALID_INPUT';
  end if;
  if t.price_type='afiliado' and v_name is null then raise exception 'ICIC_INVALID_INPUT'; end if;

  v_folio := 'ICIC-'||to_char(now() at time zone 'America/Mexico_City','YYYY')||'-'
    ||lpad(nextval('public.enrollment_folio_seq')::text,8,'0');
  insert into public.portal_interest_requests(request_id,edition_id,payload,state,folio,registration)
    values(p_request_id,p_edition_id,p_payload,'review',v_folio,p_registration||jsonb_build_object('price_type',t.price_type));
  begin
    perform public.icic_finish_portal_interest(p_request_id);
  exception when raise_exception then
    if sqlerrm<>'ICIC_CONTACT_REVIEW_REQUIRED' then raise; end if;
    -- Keep the submitted request, without merging identities or leaking existing contacts.
  end;
  return v_folio;
end;
$$;
revoke all on function public.icic_finish_portal_interest(uuid,uuid,boolean),
  public.icic_capture_portal_registration(uuid,uuid,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.icic_finish_portal_interest(uuid,uuid,boolean),
  public.icic_capture_portal_registration(uuid,uuid,jsonb,jsonb) to service_role;
commit;
