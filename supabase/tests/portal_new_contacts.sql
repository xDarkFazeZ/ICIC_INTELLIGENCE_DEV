begin;
do $$
declare c uuid:=gen_random_uuid(); ed uuid:=gen_random_uuid(); u uuid:=gen_random_uuid(); a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); f uuid:=gen_random_uuid(); i uuid:=gen_random_uuid();
  pub uuid; est uuid; p jsonb; reg jsonb; month date:=(date_trunc('month',now())+interval '2 months')::date;
begin
  insert into auth.users(id) values(u);
  insert into public.staff_profiles(id,full_name,role,active) values(u,'TEST admin','admin',true);
  -- Aísla la prueba de lo que ya esté pendiente.
  update public.portal_interest_requests set attended_at=now() where attended_at is null;
  insert into public.courses(id,title,slug,active) values(c,'TEST contactos rollback','test-con-'||c,true);
  insert into public.course_editions(id,course_id,origin,status,period_month,start_date,label,min_participants,portal_interest_enabled,visibility)
    values(ed,c,'institucional','borrador',month,month,'Grupo A',5,true,'publica');
  insert into public.edition_prices(edition_id,price_type,base_amount) values(ed,'publico',2300) returning id into pub;
  insert into public.edition_prices(edition_id,price_type,base_amount) values(ed,'estudiante',0) returning id into est;
  p:=jsonb_build_object('full_name','TEST contacto','phone_e164','','notes','');
  reg:=jsonb_build_object('price_id',pub,'invoice',false,'expected',2300,'method','efectivo','billing_name',null,'billing_rfc',null);
  perform public.icic_capture_portal_registration(a,ed,p||jsonb_build_object('email',a||'@example.invalid'),reg);
  perform public.icic_capture_portal_registration(b,ed,p||jsonb_build_object('email',b||'@example.invalid'),reg);
  perform public.icic_capture_portal_registration(f,ed,p||jsonb_build_object('email',f||'@example.invalid'),
    reg||jsonb_build_object('price_id',est,'expected',0,'method',null));
  perform public.icic_capture_portal_interest(i,ed,p||jsonb_build_object('email',i||'@example.invalid'));
  -- Con costo y solicitudes de información sí; sin costo queda inscrito y no se lista.
  if (select array_agg(request_id order by request_id) from public.icic_portal_new_contacts())
    is distinct from (select array_agg(x order by x) from unnest(array[a,b,i]) x)
    then raise exception 'TEST: wrong new contacts'; end if;
  if exists(select from public.portal_interest_requests where request_id in (a,b,f,i) and contact_accepted_at is null)
    then raise exception 'TEST: contact acceptance not recorded'; end if;
  perform public.icic_mark_contacted(a,u);
  perform public.icic_attach_document(b,'comprobante','test/'||b,'p.pdf','application/pdf',10);
  if (select array_agg(request_id) from public.icic_portal_new_contacts()) is distinct from array[i]
    or (select attended_by from public.portal_interest_requests where request_id=a)<>u
    then raise exception 'TEST: attended contacts still listed'; end if;
  begin
    perform public.icic_mark_contacted(i,gen_random_uuid());
    raise exception 'TEST: unknown actor accepted';
  exception when raise_exception then if sqlerrm<>'INVALID_ACTOR' then raise; end if; end;
  if has_function_privilege('anon','public.icic_portal_new_contacts()','execute')
    or has_function_privilege('authenticated','public.icic_mark_contacted(uuid,uuid)','execute')
    then raise exception 'TEST: private functions exposed'; end if;
end $$;
rollback;
