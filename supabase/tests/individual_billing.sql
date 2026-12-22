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
  other_group uuid := gen_random_uuid();
  other_order uuid;
  other_person uuid := gen_random_uuid();
  blocked_order uuid;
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
  insert into public.course_editions(id,course_id,origin,label,period_month)
    values(other_group,c,'institucional','Segundo grupo','2027-01-01');
  insert into public.registration_orders(edition_id,contact_id,source)
    values(other_group,p,'otro') returning id into other_order;
  insert into public.enrollments(order_id,edition_id,person_id,quoted_total)
    values(other_order,other_group,p,116);
  begin
    perform public.icic_settle(o,actor,'efectivo','test',100);
    raise exception 'Partial payment accepted';
  exception when raise_exception then
    if sqlerrm <> 'INVALID_BALANCE' then raise; end if;
  end;
  if exists(select from public.payments where order_id=o)
    or not exists(select from public.enrollments where order_id=o and status='preinscrita')
    then raise exception 'Partial payment changed the enrollment'; end if;
  perform public.icic_settle(o,actor,'efectivo','test',116);
  begin
    perform public.icic_settle(o,actor,'efectivo','test',116);
    raise exception 'Duplicate payment accepted';
  exception when raise_exception then
    if sqlerrm <> 'INVALID_BALANCE' then raise; end if;
  end;
  if not exists(select from public.icic_billing() where order_id=o and paid=116)
    or not exists(select from public.enrollments where order_id=o and status='confirmada' and confirmed_at is not null)
    or not exists(select from public.interests where id=i and status='confirmado')
    or (select count(*) from public.interest_events where interest_id=i and event_type='inscripcion_por_pago')<>1
    or (select count(*) from public.payments where order_id=o)<>1
    or not exists(select from public.icic_edition_enrollment_counts(array[d]) where confirmed_count=1 and preinscribed_count=0)
    or not exists(select from public.icic_edition_enrollment_counts(array[other_group]) where confirmed_count=0 and preinscribed_count=1)
    then raise exception 'Unexpected payment or confirmation'; end if;
  update public.course_editions set capacity=1 where id=d;
  insert into public.people(id,full_name) values(other_person,'Segundo participante');
  insert into public.registration_orders(edition_id,contact_id,source)
    values(d,other_person,'otro') returning id into blocked_order;
  insert into public.enrollments(order_id,edition_id,person_id,quoted_total)
    values(blocked_order,d,other_person,116);
  begin
    perform public.icic_settle(blocked_order,actor,'transferencia','test',116);
    raise exception 'Capacity exceeded';
  exception when raise_exception then
    if sqlerrm <> 'GROUP_FULL' then raise; end if;
  end;
  if exists(select from public.payments where order_id=blocked_order)
    or not exists(select from public.enrollments where order_id=blocked_order and status='preinscrita')
    then raise exception 'Capacity failure changed payment or enrollment'; end if;
end $$;
rollback;
