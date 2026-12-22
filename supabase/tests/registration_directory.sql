begin;
do $$
declare
  c uuid:=gen_random_uuid();
  d uuid:=gen_random_uuid();
  t uuid:=gen_random_uuid();
  p uuid:=gen_random_uuid();
  i uuid:=gen_random_uuid();
  o uuid;
  r public.icic_directory;
  changes jsonb;
begin
  insert into public.courses(id,title,slug,active) values(c,'Curso prueba','test-'||c,true);
  insert into public.course_editions(id,course_id,origin,label,period_month)
    values(d,c,'demanda','Prueba','2027-01-01');
  insert into public.edition_prices(id,edition_id,price_type,base_amount,tax_mode,invoice_tax_rate)
    values(t,d,'publico',100,'invoice_optional',16);
  insert into public.people(id,full_name) values(p,'Persona de prueba');
  insert into public.interests(id,person_id,course_id,edition_id,period_month,type,source)
    values(i,p,c,d,'2027-01-01','individual','otro');
  select * into strict r from public.icic_directory where person_id=p and status='interesada';
  changes:=jsonb_build_object('name','Nombre actualizado','email',p::text||'@example.invalid',
    'affiliated',true,'person_revision',r.person_revision,'revision',r.revision);
  perform public.icic_edit_registration(i,changes);
  o:=public.icic_pre_register(i,t,false,100);
  select * into strict r from public.icic_directory where person_id=p;
  if r.status<>'preinscrita' or not r.cmic_affiliated or r.full_name<>'Nombre actualizado' then raise exception 'Invalid conversion'; end if;
  changes:=changes||jsonb_build_object('invoice',true,'price_id',t,'expected',116,
    'person_revision',r.person_revision,'revision',r.revision);
  perform public.icic_edit_registration(r.id,changes);
  select * into strict r from public.icic_directory where person_id=p;
  if r.quoted_total<>116 or not r.requires_invoice then raise exception 'Tax not saved'; end if;
  insert into public.payments(order_id,method,reported_amount) values(o,'efectivo',116);
  begin
    perform public.icic_edit_registration(r.id,changes);
    raise exception 'Payment lock failed';
  exception when raise_exception then
    if sqlerrm <> 'QUOTE_LOCKED' then raise; end if;
  end;
  update public.enrollments set status='confirmada',confirmed_at=now() where id=r.id;
  select * into strict r from public.icic_directory where person_id=p and status='confirmada' and not can_quote;
end $$;
rollback;
