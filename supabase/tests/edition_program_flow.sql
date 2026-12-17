-- Sesiones, tarifas condicionales y cupos pendientes. Todas las escrituras se revierten.
begin;
do $$
declare
  v_course uuid:=gen_random_uuid();v_id uuid:=gen_random_uuid();v_bad uuid:=gen_random_uuid();
  v_a uuid:=gen_random_uuid();v_b uuid:=gen_random_uuid();v_payload jsonb;v_row record;v_prices jsonb;
begin
  insert into public.courses(id,title,slug,active)values(v_course,'PRUEBA SQL programa','prueba-programa-'||v_course::text,false);
  v_prices:=jsonb_build_array(
    jsonb_build_object('price_type','afiliado','base_amount','1800','tax_amount','0','tax_mode','fixed','invoice_tax_rate','0'),
    jsonb_build_object('price_type','publico','base_amount','2300','tax_amount','0','tax_mode','invoice_optional','invoice_tax_rate','16'),
    jsonb_build_object('price_type','estudiante','base_amount','1300','tax_amount','0','tax_mode','fixed','invoice_tax_rate','0'));
  v_payload:=jsonb_build_object('course_id',v_course,'label','Enero 2027 programa','period_month','2027-01-01','origin','institucional','status','borrador',
    'start_date','2027-01-14','end_date','2027-01-18','modality','presencial','location','Aula propuesta','syllabus','',
    'min_participants',5,'capacity',null,'notes','Prueba reversible','public_base','2300','public_tax','0','activity_type','curso',
    'facilitator_name','PRUEBA Instructor','facilitator_role','instructor','facilitator_status','propuesto','location_confirmed',false,'syllabus_delivery','individual',
    'prices',v_prices,'sessions',jsonb_build_array(
      jsonb_build_object('id',v_a,'starts_local','2027-01-14T16:30','ends_local','2027-01-14T20:30'),
      jsonb_build_object('id',v_b,'starts_local','2027-01-18T16:30','ends_local','2027-01-18T20:30')));
  perform public.icic_save_edition_program(v_id,0,v_payload);
  perform public.icic_save_edition_program(v_id,0,v_payload);
  select * into v_row from public.course_editions where id=v_id;
  if v_row.capacity is not null or v_row.min_participants<>5 or v_row.facilitator_status<>'propuesto'
    or v_row.location_confirmed or v_row.syllabus is not null or v_row.syllabus_delivery<>'individual' or v_row.revision<>1 then
    raise exception 'TEST: no preserva condiciones pendientes/temario individual o duplica reintento';end if;
  if (select count(*) from public.edition_sessions where edition_id=v_id)<>2
    or (select starts_at from public.edition_sessions where id=v_a)<>'2027-01-14T22:30:00Z'::timestamptz then
    raise exception 'TEST: sesiones o zona horaria incorrectas';end if;
  select * into v_row from public.edition_prices where edition_id=v_id and price_type='publico';
  if v_row.base_amount<>2300 or v_row.tax_amount<>0 or v_row.invoice_tax_rate<>16 or v_row.tax_mode<>'invoice_optional'
    or round(v_row.base_amount*v_row.invoice_tax_rate/100,2)<>368 then raise exception 'TEST: IVA condicional no coincide';end if;
  if (select count(*) from public.edition_prices where edition_id=v_id)<>3 then raise exception 'TEST: faltan tarifas';end if;
  perform public.icic_save_edition_program(v_id,1,v_payload||jsonb_build_object('facilitator_name','PRUEBA Reemplazo'));
  if (select count(*) from public.edition_sessions where edition_id=v_id)<>2
    or not exists(select 1 from public.edition_sessions where id=v_a and edition_id=v_id) then raise exception 'TEST: edición duplicó sesiones';end if;
  begin
    perform public.icic_save_edition_program(v_id,1,v_payload);
    raise exception 'TEST: aceptó formulario obsoleto';
  exception when raise_exception then if sqlerrm<>'ICIC_EDITION_CONFLICT' then raise;end if;end;
  begin
    perform public.icic_save_edition_program(v_bad,0,v_payload||jsonb_build_object('sessions',jsonb_build_array(
      jsonb_build_object('id',gen_random_uuid(),'starts_local','2027-01-14T16:30','ends_local','2027-01-14T20:30'),
      jsonb_build_object('id',gen_random_uuid(),'starts_local','2027-01-14T18:30','ends_local','2027-01-14T21:30'))));
    raise exception 'TEST: aceptó sesiones traslapadas';
  exception when raise_exception then if sqlerrm<>'ICIC_OVERLAPPING_SESSIONS' then raise;end if;end;
  begin
    perform public.icic_save_edition_program(v_bad,0,v_payload||jsonb_build_object('prices',jsonb_build_array(
      jsonb_build_object('price_type','afiliado','base_amount','1800','tax_amount','0','tax_mode','invoice_optional','invoice_tax_rate','16'))));
    raise exception 'TEST: aceptó IVA por factura en afiliado';
  exception when raise_exception then if sqlerrm<>'ICIC_INVALID_PRICE' then raise;end if;end;
  if exists(select 1 from public.course_editions where id=v_bad) then raise exception 'TEST: dejó una edición parcial al fallar';end if;
  begin
    perform public.icic_save_edition_program(v_bad,0,v_payload||jsonb_build_object('prices',jsonb_build_array(
      jsonb_build_object('price_type','afiliado','base_amount','1800','tax_amount','288','tax_mode','fixed','invoice_tax_rate','0'))));
    raise exception 'TEST: aceptó impuesto fijo adicional en tarifa final';
  exception when raise_exception then if sqlerrm<>'ICIC_INVALID_PRICE' then raise;end if;end;
  if has_function_privilege('anon','public.icic_save_edition_program(uuid,integer,jsonb)','EXECUTE')
    or has_function_privilege('authenticated','public.icic_save_edition_program(uuid,integer,jsonb)','EXECUTE') then raise exception 'TEST: RPC expuesta';end if;
end;
$$;
rollback;
select 'Programa, horarios, tarifas e IVA condicional correctos; datos revertidos.' as result;
