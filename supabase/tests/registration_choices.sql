-- Synthetic records only. All rows are rolled back.
begin;
do $$
declare
  c uuid:=gen_random_uuid();
  d uuid:=gen_random_uuid();
  t uuid:=gen_random_uuid();
  req uuid:=gen_random_uuid();
  payload jsonb;
  created jsonb;
  o uuid;
  p uuid;
begin
  insert into public.courses(id,title,slug,active) values(c,'Prueba de preinscripción','test-'||c,true);
  insert into public.course_editions(id,course_id,origin,label,period_month)
    values(d,c,'demanda','Prueba','2027-01-01');
  insert into public.edition_prices(id,edition_id,price_type,base_amount,tax_mode,invoice_tax_rate)
    values(t,d,'publico',100,'invoice_optional',16);
  payload:=jsonb_build_object('course_id',c,'edition_id',d,'period_month','2027-01-01',
    'full_name','Prueba de registro','email',req::text||'@example.invalid','source','otro',
    'price_id',t,'invoice',true,'expected',116);
  created:=public.icic_capture_registration(req,payload);
  o:=(created->>'order_id')::uuid;
  if created is distinct from public.icic_capture_registration(req,payload)
    or not exists(select from public.icic_registration_list() where order_id=o and total=116 and paid=0 and requires_invoice)
    or exists(select from public.interests x where x.id=(created->>'interest_id')::uuid and public.icic_interest_is_pending(x))
    then raise exception 'Invalid registration'; end if;
  insert into public.people(full_name) values('Prueba de tarifa') returning id into p;
  insert into public.registration_orders(edition_id,contact_id,source) values(d,p,'otro') returning id into o;
  insert into public.enrollments(order_id,edition_id,person_id,quoted_total) values(o,d,p,null);
  if not exists(select from public.icic_registration_list() where order_id=o and total is null and paid=0)
    then raise exception 'Expected unpriced enrollment'; end if;
  perform public.icic_set_registration_price(o,t,false,100);
  if not exists(select from public.icic_registration_list() where order_id=o and total=100 and paid=0 and not requires_invoice)
    then raise exception 'Invalid quote'; end if;
  begin
    perform public.icic_set_registration_price(o,t,true,116);
    raise exception 'Price overwritten';
  exception when raise_exception then
    if sqlerrm <> 'INVALID_ORDER' then raise; end if;
  end;
end $$;
rollback;
