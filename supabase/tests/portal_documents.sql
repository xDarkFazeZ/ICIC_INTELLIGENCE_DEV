begin;
do $$
declare admin_id uuid; c uuid:=gen_random_uuid(); ed uuid:=gen_random_uuid(); k uuid:=gen_random_uuid(); k2 uuid:=gen_random_uuid();
  pub uuid; p jsonb; reg jsonb; f text; t jsonb; o uuid; pay uuid; n integer:=0; left_over numeric;
  month date:=(date_trunc('month',now())+interval '2 months')::date;
begin
  select id into strict admin_id from public.staff_profiles where role='admin' and active limit 1;
  insert into public.courses(id,title,slug,active) values(c,'TEST documentos rollback','test-doc-'||c,true);
  insert into public.course_editions(id,course_id,origin,status,period_month,start_date,end_date,label,min_participants,capacity,portal_interest_enabled,visibility)
    values(ed,c,'institucional','borrador',month,month,month,'Grupo',5,null,true,'publica');
  insert into public.edition_prices(edition_id,price_type,base_amount,tax_amount,tax_mode,invoice_tax_rate) values(ed,'publico',2300,0,'invoice_optional',16) returning id into pub;
  p:=jsonb_build_object('full_name','TEST portal','email','doc.'||k||'@example.invalid','phone_e164','','notes','');
  reg:=jsonb_build_object('price_id',pub,'invoice',true,'expected',2668,'method','transferencia','billing_name',null,'billing_rfc',null);
  f:=public.icic_capture_portal_registration(k,ed,p,reg);

  t:=public.icic_tracking(k);
  o:=(t->>'order_id')::uuid;
  if t->>'folio'<>f or (t->>'total')::numeric<>2668 or (t->>'reviewing')::boolean or t->>'status'<>'preinscrita'
    or public.icic_tracking(o)->>'folio'<>f or public.icic_tracking(gen_random_uuid()) is not null
    then raise exception 'TEST: tracking incorrect %',t; end if;

  -- Constancia no abre pago. Comprobante sí, y solo uno a la vez.
  perform public.icic_attach_document(k,'constancia','t/'||k||'/1','c.pdf','application/pdf',10);
  if exists(select from public.payments where order_id=o) then raise exception 'TEST: certificate opened payment'; end if;
  perform public.icic_attach_document(k,'comprobante','t/'||k||'/2','p.pdf','application/pdf',10);
  select id into strict pay from public.payments where order_id=o and status='por_validar' and reported_amount=2668 and method='transferencia';
  if not (public.icic_tracking(k)->>'reviewing')::boolean or not (public.icic_tracking(o)->>'has_tax_certificate')::boolean
    or not exists(select from public.portal_documents where payment_id=pay) then raise exception 'TEST: receipt not in review'; end if;
  begin
    perform public.icic_attach_document(o,'comprobante','t/'||k||'/3','p.pdf','application/pdf',10);
    raise exception 'TEST: second receipt accepted';
  exception when raise_exception then if sqlerrm<>'ICIC_IN_REVIEW' then raise; end if; end;
  begin
    perform public.icic_record_payment(o,admin_id,'efectivo','X',100,2668);
    raise exception 'TEST: payment recorded during review';
  exception when raise_exception then if sqlerrm<>'INVALID_BALANCE' then raise; end if; end;

  -- Rechazo con motivo visible y nuevo intento.
  begin
    perform public.icic_review_payment(pay,admin_id,false,null,null,null,' ');
    raise exception 'TEST: rejection without reason';
  exception when raise_exception then if sqlerrm<>'REASON_REQUIRED' then raise; end if; end;
  perform public.icic_review_payment(pay,admin_id,false,null,null,null,'No se ve el importe');
  if public.icic_tracking(k)->>'rejection'<>'No se ve el importe' or public.icic_tracking(k)->>'rejected_method'<>'transferencia'
    then raise exception 'TEST: rejection hidden'; end if;
  begin
    perform public.icic_attach_document(k,'carta_fecap','t/'||k||'/4','p.pdf','application/pdf',10);
    raise exception 'TEST: unexpected letter accepted';
  exception when raise_exception then if sqlerrm<>'ICIC_NOT_EXPECTED' then raise; end if; end;

  -- Abono y liquidación con las reglas de cobro existentes.
  perform public.icic_attach_document(k,'comprobante','t/'||k||'/5','p.jpg','image/jpeg',10);
  select id into strict pay from public.payments where order_id=o and status='por_validar';
  begin
    perform public.icic_review_payment(pay,gen_random_uuid(),true,'REF-1',1000,2668,null);
    raise exception 'TEST: unknown reviewer accepted';
  exception when raise_exception then if sqlerrm<>'INVALID_PAYMENT' then raise; end if; end;
  begin
    perform public.icic_review_payment(pay,admin_id,true,'REF-1',3000,2668,null);
    raise exception 'TEST: excess accepted';
  exception when raise_exception then if sqlerrm<>'INVALID_BALANCE' then raise; end if; end;
  if not exists(select from public.payments where id=pay and status='por_validar')
    or not exists(select from public.portal_documents where payment_id=pay) then raise exception 'TEST: failed review lost data'; end if;
  left_over:=public.icic_review_payment(pay,admin_id,true,'REF-1',1000,2668,null);
  if left_over<>1668 or public.icic_tracking(k)->>'status'<>'preinscrita' or (public.icic_tracking(k)->>'paid')::numeric<>1000
    or not exists(select from public.portal_documents d join public.payments a on a.id=d.payment_id where d.path='t/'||k||'/5' and a.status='validado')
    then raise exception 'TEST: partial approval incorrect'; end if;
  perform public.icic_attach_document(k,'comprobante','t/'||k||'/6','p.jpg','image/jpeg',10);
  select id into strict pay from public.payments where order_id=o and status='por_validar' and reported_amount=1668;
  left_over:=public.icic_review_payment(pay,admin_id,true,'REF-2',1668,1668,null);
  if left_over<>0 or public.icic_tracking(k)->>'status'<>'confirmada' then raise exception 'TEST: settlement incorrect'; end if;
  begin
    perform public.icic_attach_document(k,'comprobante','t/'||k||'/7','p.jpg','image/jpeg',10);
    raise exception 'TEST: settled order accepts receipts';
  exception when raise_exception then if sqlerrm<>'ICIC_NOT_EXPECTED' then raise; end if; end;

  -- FECAP con identidad por revisar: la carta espera y abre el pago al resolver.
  reg:=reg||'{"method":"fecap","billing_name":"TEST Empresa","billing_rfc":"ABC010203AB1"}';
  perform public.icic_capture_portal_registration(k2,ed,p||'{"full_name":"Otra persona"}',reg);
  perform public.icic_attach_document(k2,'carta_fecap','t/'||k2||'/1','carta.pdf','application/pdf',10);
  if public.icic_tracking(k2)->>'order_id' is not null or not (public.icic_tracking(k2)->>'reviewing')::boolean
    then raise exception 'TEST: letter before identity incorrect'; end if;
  perform public.icic_finish_portal_interest(k2,null,true);
  o:=(public.icic_tracking(k2)->>'order_id')::uuid;
  if not exists(select from public.payments a join public.portal_documents d on d.payment_id=a.id
    where a.order_id=o and a.method='fecap' and a.status='por_validar') then raise exception 'TEST: letter not attached'; end if;

  -- Enlace anulado, vencido y permisos.
  insert into public.revoked_tracking_links(id) values(k2);
  if public.icic_tracking(k2) is not null then raise exception 'TEST: revoked link works'; end if;
  update public.course_editions set start_date='2026-01-10',end_date='2026-01-10' where id=ed;
  if public.icic_tracking(k) is not null then raise exception 'TEST: expired link works'; end if;
  if has_table_privilege('anon','public.portal_documents','select') or has_function_privilege('authenticated','public.icic_tracking(uuid)','execute')
    or has_function_privilege('anon','public.icic_review_payment(uuid,uuid,boolean,text,numeric,numeric,text)','execute')
    or exists(select from storage.buckets where id='comprobantes' and public) then raise exception 'TEST: private data exposed'; end if;
end $$;
rollback;
