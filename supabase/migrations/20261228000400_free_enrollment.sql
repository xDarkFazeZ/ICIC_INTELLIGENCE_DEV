-- Las actividades sin costo inscriben al registrarse: no hay pago que validar.
begin;
-- El mínimo no limita el registro. Solo cuenta el cupo, si la edición lo tiene.
create function public.icic_confirm_free(o_id uuid)
returns void language plpgsql security invoker set search_path='' as $$
declare
  grp public.course_editions;
  seats integer;
begin
  select d.* into grp from public.course_editions d
    join public.registration_orders o on o.edition_id=d.id where o.id=o_id for update of d;
  if not found or grp.archived_at is not null or grp.status in ('cancelada','reprogramada') then return; end if;
  perform 1 from public.registration_orders where id=o_id for update;
  -- Solo órdenes totalmente sin costo y sin movimientos de pago.
  if exists(select from public.enrollments where order_id=o_id and status<>'cancelada' and quoted_total is distinct from 0)
    or exists(select from public.payments where order_id=o_id) then return; end if;
  select count(*) into seats from public.enrollments where order_id=o_id and status='preinscrita';
  if seats=0 or (grp.capacity is not null and seats+(
    select count(*) from public.enrollments where edition_id=grp.id and status='confirmada')>grp.capacity) then return; end if;
  with enrolled as (
    update public.enrollments set status='confirmada',confirmed_at=clock_timestamp()
    where order_id=o_id and status='preinscrita' returning interest_id,person_id,folio
  ), linked as (
    update public.interests i set status='confirmado'
    from enrolled e where i.id=e.interest_id and i.person_id=e.person_id and i.edition_id=grp.id
      and i.type='individual' and i.archived_at is null
      and i.status in ('registrado','espera_oferta','oferta_enviada','inscripcion_pendiente')
    returning i.id,e.folio
  )
  insert into public.interest_events(interest_id,event_type,notes)
    select id,'inscripcion_sin_costo','Inscripción confirmada, actividad sin costo · '||folio from linked;
end $$;
revoke all on function public.icic_confirm_free(uuid) from public,anon,authenticated;
grant execute on function public.icic_confirm_free(uuid) to service_role;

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
      -- El cliente se declaró afiliado. El personal lo comprueba al confirmar la tarifa en Pagos.
      if r.registration->>'price_type'='afiliado' then
        update public.people set cmic_affiliated=true where id=i.person_id and cmic_affiliated is distinct from true;
      end if;
      if v_linked then
        update public.interests set status='inscripcion_pendiente',edition_id=ed.id where id=i.id;
      end if;
      insert into public.interest_events(interest_id,event_type,channel,notes)
        values(i.id,'preinscripcion_portal','portal','Preinscripción '||r.folio);
      perform public.icic_confirm_free(v_order);
    end if;
  end if;

  update public.portal_interest_requests set state='registered',interest_id=i.id,order_id=v_order,resolved_at=now()
    where request_id=p_request_id;
end;
$$;

create or replace function public.icic_choose_price(i_id uuid,o_id uuid,price_id uuid,invoice boolean,expected numeric,public_discount boolean)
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
  perform public.icic_confirm_free(target);
  return target;
end $$;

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
    perform public.icic_confirm_free(oid_new);
  end if;
  return result || jsonb_build_object('order_id',oid_new);
end $$;
commit;
