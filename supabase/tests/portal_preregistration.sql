begin;
do $$
declare c uuid:=gen_random_uuid(); ed uuid:=gen_random_uuid(); ed2 uuid:=gen_random_uuid(); k uuid:=gen_random_uuid(); k2 uuid:=gen_random_uuid(); k3 uuid:=gen_random_uuid(); k4 uuid:=gen_random_uuid();
  pub uuid; afi uuid; est uuid; free uuid; p jsonb; reg jsonb; f text; f2 text; e public.enrollments; o public.registration_orders; bad jsonb;
  month date:=(date_trunc('month',now())+interval '2 months')::date;
begin
  insert into public.courses(id,title,slug,active) values(c,'TEST preinscripcion rollback','test-pre-'||c,true);
  insert into public.course_editions(id,course_id,origin,status,period_month,start_date,label,min_participants,capacity,portal_interest_enabled,visibility)
    values(ed,c,'institucional','borrador',month,month,'Grupo A',5,null,true,'publica'),(ed2,c,'institucional','borrador',month,month,'Grupo B',5,null,true,'publica');
  insert into public.edition_prices(edition_id,price_type,base_amount,tax_amount,tax_mode,invoice_tax_rate) values(ed,'publico',2300,0,'invoice_optional',16) returning id into pub;
  insert into public.edition_prices(edition_id,price_type,base_amount) values(ed,'afiliado',1800) returning id into afi;
  insert into public.edition_prices(edition_id,price_type,base_amount) values(ed,'estudiante',1300) returning id into est;
  insert into public.edition_prices(edition_id,price_type,base_amount) values(ed2,'publico',0) returning id into free;
  p:=jsonb_build_object('full_name','TEST portal','email','pre.'||k||'@example.invalid','phone_e164','','notes','');
  reg:=jsonb_build_object('price_id',pub,'invoice',true,'expected',2668,'method','transferencia','billing_name',null,'billing_rfc',null);

  -- Público con factura: IVA, folio único y repetición sin duplicados.
  f:=public.icic_capture_portal_registration(k,ed,p,reg);
  if public.icic_capture_portal_registration(k,ed,p,reg)<>f then raise exception 'TEST: replay changed folio'; end if;
  select * into strict e from public.enrollments where folio=f;
  select * into strict o from public.registration_orders where id=e.order_id;
  if e.quoted_total<>2668 or not e.requires_invoice or e.status<>'preinscrita' or e.edition_price_id<>pub or e.interest_id is null
    or o.requested_method<>'transferencia' or o.source<>'portal' or o.rate_verified_at is null
    or exists(select from public.payments where order_id=o.id)
    or (select status from public.interests where id=e.interest_id)<>'inscripcion_pendiente'
    or not exists(select from public.icic_directory where folio=f and status='preinscrita')
    then raise exception 'TEST: public registration incorrect'; end if;
  begin
    perform public.icic_capture_portal_registration(k,ed,p,reg||'{"method":"efectivo"}');
    raise exception 'TEST: changed request accepted';
  exception when raise_exception then if sqlerrm<>'ICIC_REQUEST_CHANGED' then raise; end if; end;

  -- Importes, métodos y datos que no corresponden.
  foreach bad in array array[
    reg||'{"expected":1}', reg||jsonb_build_object('price_id',free)
  ] loop
    begin
      perform public.icic_capture_portal_registration(gen_random_uuid(),ed,p,bad);
      raise exception 'TEST: price accepted';
    exception when raise_exception then if sqlerrm<>'ICIC_PRICE_CHANGED' then raise; end if; end;
  end loop;
  foreach bad in array array[
    reg||'{"method":null}', reg||'{"method":"tarjeta"}', reg||'{"method":"fecap"}',
    reg||'{"method":"fecap","billing_name":"Empresa","billing_rfc":"mal"}', reg||'{"total":0}',
    reg||jsonb_build_object('price_id',afi,'expected',1800)
  ] loop
    begin
      perform public.icic_capture_portal_registration(gen_random_uuid(),ed,p,bad);
      raise exception 'TEST: invalid registration accepted %',bad;
    exception when raise_exception then if sqlerrm<>'ICIC_INVALID_INPUT' then raise; end if; end;
  end loop;

  -- Contacto repetido: responde con folio, sin orden hasta que el personal confirme quién es.
  reg:=jsonb_build_object('price_id',afi,'invoice',true,'expected',1800,'method','fecap','billing_name','TEST Constructora','billing_rfc','ABC010203AB1');
  f2:=public.icic_capture_portal_registration(k2,ed,p||'{"full_name":"Otra persona"}',reg);
  if f2=f or exists(select from public.enrollments where folio=f2)
    or (select state from public.portal_interest_requests where request_id=k2)<>'review'
    then raise exception 'TEST: contact match not held'; end if;
  update public.edition_prices set base_amount=1900 where id=afi;
  perform public.icic_finish_portal_interest(k2,null,true);
  select * into strict e from public.enrollments where folio=f2;
  select * into strict o from public.registration_orders where id=e.order_id;
  if e.quoted_total<>1800 or o.requested_method<>'fecap' or o.billing_rfc<>'ABC010203AB1' or o.rate_verified_at is not null
    then raise exception 'TEST: affiliate registration incorrect'; end if;

  if (select cmic_affiliated from public.people where id=e.person_id) is distinct from true
    or (select cmic_affiliated from public.people where id=(select person_id from public.enrollments where folio=f)) is not null
    then raise exception 'TEST: affiliation not assigned'; end if;

  -- La misma persona repite: conserva su orden original.
  reg:=jsonb_build_object('price_id',est,'invoice',false,'expected',1300,'method','efectivo','billing_name',null,'billing_rfc',null);
  perform public.icic_capture_portal_registration(k3,ed,p,reg);
  perform public.icic_finish_portal_interest(k3,(select person_id from public.enrollments where folio=f),false);
  if (select count(*) from public.enrollments where edition_id=ed)<>2
    or (select order_id from public.portal_interest_requests where request_id=k3)<>(select order_id from public.enrollments where folio=f)
    then raise exception 'TEST: duplicate person created another order'; end if;

  -- Otra edición del mismo curso y mes, sin costo.
  reg:=jsonb_build_object('price_id',free,'invoice',false,'expected',0,'method',null,'billing_name','TEST Empresa','billing_rfc',null);
  f2:=public.icic_capture_portal_registration(k4,ed2,p,reg);
  perform public.icic_finish_portal_interest(k4,(select person_id from public.enrollments where folio=f),false);
  -- Se inscribe sin pago aunque el mínimo sea otro; con el cupo lleno queda preinscrita.
  select * into strict e from public.enrollments where folio=f2;
  if e.status<>'confirmada' or e.confirmed_at is null or exists(select from public.payments where order_id=e.order_id)
    or (e.interest_id is not null and (select status from public.interests where id=e.interest_id)<>'confirmado')
    or (select status from public.enrollments where folio=f)<>'preinscrita'
    then raise exception 'TEST: free enrollment not confirmed'; end if;
  for n in 1..5 loop
    perform public.icic_capture_portal_registration(gen_random_uuid(),ed2,p||jsonb_build_object('email',gen_random_uuid()||'@example.invalid'),reg);
  end loop;
  if (select count(*) from public.enrollments where edition_id=ed2 and status='confirmada')<>6
    then raise exception 'TEST: minimum limited free enrollment'; end if;
  update public.enrollments set status='preinscrita',confirmed_at=null where id=e.id;
  update public.course_editions set capacity=5 where id=ed2;
  perform public.icic_confirm_free(e.order_id);
  if (select status from public.enrollments where id=e.id)<>'preinscrita' then raise exception 'TEST: capacity exceeded'; end if;
  if (select quoted_total from public.enrollments where folio=f2)<>0
    or (select billing_name from public.registration_orders where id=(select order_id from public.enrollments where folio=f2)) is distinct from 'TEST Empresa' then raise exception 'TEST: free registration failed'; end if;

  -- Grupo ya iniciado.
  update public.course_editions set start_date=(now() at time zone 'America/Mexico_City')::date-1 where id=ed2;
  begin
    perform public.icic_capture_portal_registration(gen_random_uuid(),ed2,p,reg);
    raise exception 'TEST: started edition accepted';
  exception when raise_exception then if sqlerrm<>'ICIC_PORTAL_UNAVAILABLE' then raise; end if; end;

  -- El registro de interés sigue sin crear inscripción.
  k:=gen_random_uuid();
  perform public.icic_capture_portal_interest(k,ed,p||jsonb_build_object('email','int.'||k||'@example.invalid'));
  if not exists(select from public.portal_interest_requests where request_id=k and state='registered' and order_id is null and folio is null)
    then raise exception 'TEST: interest flow changed'; end if;
  if has_function_privilege('anon','public.icic_capture_portal_registration(uuid,uuid,jsonb,jsonb)','execute')
    or has_function_privilege('anon','public.icic_confirm_free(uuid)','execute')
    or has_table_privilege('authenticated','public.payment_accounts','select')
    then raise exception 'TEST: private functions/data exposed'; end if;
end $$;
rollback;
