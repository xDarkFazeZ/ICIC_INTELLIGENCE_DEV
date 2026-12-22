begin;
do $$
declare
 c uuid:=gen_random_uuid(); d uuid:=gen_random_uuid(); t uuid:=gen_random_uuid();
 p uuid:=gen_random_uuid(); i uuid:=gen_random_uuid(); o uuid; r public.icic_directory; payload jsonb;
begin
 insert into public.courses(id,title,slug,active) values(c,'Curso prueba','test-'||c,true);
 payload:=jsonb_build_object('course_id',c,'label','Prueba','period_month','2027-01-01','origin','institucional',
 'status','borrador','min_participants',1,'public_base','2300','public_tax','0');
 perform public.icic_save_edition(d,0,payload);
 perform public.icic_save_edition(d,1,payload||'{"status":"aprobada"}'::jsonb);
 if not exists(select from public.course_editions where id=d and status='aprobada') then raise exception 'Inactive'; end if;
 insert into public.edition_prices(id,edition_id,price_type,base_amount,tax_mode,invoice_tax_rate)
 values(t,d,'afiliado',1800,'fixed',0);
 insert into public.people(id,full_name,cmic_affiliated) values(p,'Ejemplo de prueba',false);
 insert into public.interests(id,person_id,course_id,type,source) values(i,p,c,'individual','otro');
 perform public.icic_set_interest_period(i,'2027-01-01',d);
 o:=public.icic_choose_price(i,null,t,true,1800,true);
 if not exists(select from public.icic_registration_list() where order_id=o and price_type='publico_afiliado'
    and total=1800 and requires_invoice and paid=0) then raise exception 'Wrong discount';end if;
 select * into strict r from public.icic_directory where order_id=o;
 if r.cmic_affiliated or r.price_type<>'publico_afiliado' then raise exception 'Wrong affiliation'; end if;
 perform public.icic_edit_registration(r.id,jsonb_build_object('name',r.full_name,'affiliated',false,'revision',r.revision,
   'person_revision',r.person_revision,'invoice',true,'expected',1800,'price_id',t,'public_discount',false));
 if not exists(select from public.icic_registration_list() where order_id=o and price_type='afiliado'
    and total=1800 and requires_invoice and paid=0) then raise exception 'Affiliate invoice';end if;
end $$;
rollback;
