-- La tarifa de afiliado elegida en el portal marca la afiliación en la ficha del alumno.
begin;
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
    end if;
  end if;

  update public.portal_interest_requests set state='registered',interest_id=i.id,order_id=v_order,resolved_at=now()
    where request_id=p_request_id;
end;
$$;
-- Preinscripciones ya recibidas. Respeta la afiliación que el personal haya definido.
update public.people p set cmic_affiliated=true
where p.cmic_affiliated is null and exists(
  select from public.portal_interest_requests r join public.enrollments e on e.folio=r.folio
  where e.person_id=p.id and e.status<>'cancelada' and r.registration->>'price_type'='afiliado');
commit;
