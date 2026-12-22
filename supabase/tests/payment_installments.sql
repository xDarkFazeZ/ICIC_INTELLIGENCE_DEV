begin;
do $$
declare
  admin_id uuid;
  c uuid:=gen_random_uuid(); d uuid:=gen_random_uuid(); p uuid:=gen_random_uuid();
  i uuid:=gen_random_uuid(); t uuid:=gen_random_uuid(); o uuid;
  remaining numeric;
  invalid numeric;
begin
  select id into strict admin_id from public.staff_profiles where role='admin' and active limit 1;
  insert into public.courses(id,title,slug,active) values(c,'Prueba de abonos','test-'||c,true);
  insert into public.course_editions(id,course_id,origin,label,period_month)
    values(d,c,'institucional','Prueba','2027-01-01');
  insert into public.people(id,full_name) values(p,'Participante de prueba');
  insert into public.interests(id,course_id,person_id,edition_id,type,period_month,source)
    values(i,c,p,d,'individual','2027-01-01','otro');
  insert into public.edition_prices(id,edition_id,price_type,base_amount,tax_mode,invoice_tax_rate)
    values(t,d,'afiliado',1800,'fixed',0);
  o:=public.icic_pre_register(i,t,true,1800);
  remaining:=public.icic_record_payment(o,admin_id,'efectivo','A-1',500,1800);
  if remaining<>1300 or not exists(select from public.icic_directory where order_id=o
    and paid=500 and status='preinscrita' and not can_quote) then raise exception 'Invalid deposit'; end if;
  foreach invalid in array array[0,-1,0.001,1300.01,1800] loop
    begin
      perform public.icic_record_payment(o,admin_id,'efectivo','X',invalid,1300);
      raise exception 'Invalid payment accepted';
    exception when raise_exception then
      if sqlerrm<>'INVALID_BALANCE' then raise; end if;
    end;
  end loop;
  begin
    perform public.icic_record_payment(o,admin_id,'efectivo',' a-1 ',500,1300);
    raise exception 'Duplicate reference accepted';
  exception when raise_exception then
    if sqlerrm<>'DUPLICATE_REFERENCE' then raise; end if;
  end;
  begin
    perform public.icic_record_payment(o,admin_id,'efectivo','A-2',500,1800);
    raise exception 'Stale balance accepted';
  exception when raise_exception then
    if sqlerrm<>'INVALID_BALANCE' then raise; end if;
  end;
  remaining:=public.icic_record_payment(o,admin_id,'transferencia','A-2',799.99,1300);
  if remaining<>500.01 or not exists(select from public.icic_edition_enrollment_counts(array[d])
    where confirmed_count=0 and preinscribed_count=1) then raise exception 'Premature confirmation';end if;
  remaining:=public.icic_record_payment(o,admin_id,'efectivo','A-3',500.01,500.01);
  if remaining<>0 or not exists(select from public.icic_directory where order_id=o and paid=1800 and status='confirmada')
    or not exists(select from public.icic_edition_enrollment_counts(array[d]) where confirmed_count=1 and preinscribed_count=0)
    or not exists(select from public.icic_payment_history(array[o]) where jsonb_array_length(entries)=3)
    or (select count(*) from public.payment_reviews v join public.payments a on a.id=v.payment_id where a.order_id=o)<>3
    or (select count(*) from public.interest_events where interest_id=i and event_type='inscripcion_por_pago')<>1
    then raise exception 'Invalid final settlement'; end if;
end $$;
rollback;
