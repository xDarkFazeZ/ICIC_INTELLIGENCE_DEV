-- Run only on a test database with an active administrator.
begin;
do $$
declare
  actor uuid;
  c uuid := gen_random_uuid();
  d uuid := gen_random_uuid();
  p uuid := gen_random_uuid();
  i uuid := gen_random_uuid();
  t uuid := gen_random_uuid();
  o uuid;
begin
  select id into strict actor from public.staff_profiles where role='admin' and active limit 1;
  insert into public.courses(id,title,slug,active) values(c,'Prueba de pago','test-'||c,true);
  insert into public.course_editions(id,course_id,origin,label,period_month)
    values(d,c,'demanda','Prueba','2027-01-01');
  insert into public.people(id,full_name) values(p,'Participante de prueba');
  insert into public.interests(id,course_id,person_id,edition_id,type,period_month,source)
    values(i,c,p,d,'individual','2027-01-01','otro');
  insert into public.edition_prices(id,edition_id,price_type,base_amount,tax_mode,invoice_tax_rate)
    values(t,d,'publico',100,'invoice_optional',16);
  o := public.icic_pre_register(i,t,true,116);
  if exists(select from public.interests x where x.id=i and public.icic_interest_is_pending(x))
    or not exists(select from public.icic_billing() where order_id=o and total=116 and paid=0)
    then raise exception 'Expected unpaid pre-registration'; end if;
  perform public.icic_settle(o,actor,'efectivo','test',116);
  begin
    perform public.icic_settle(o,actor,'efectivo','test',116);
    raise exception 'Duplicate payment accepted';
  exception when raise_exception then
    if sqlerrm <> 'INVALID_BALANCE' then raise; end if;
  end;
  if not exists(select from public.icic_billing() where order_id=o and paid=116)
    or not exists(select from public.enrollments where order_id=o and status='preinscrita')
    then raise exception 'Unexpected payment or confirmation'; end if;
end $$;
rollback;
