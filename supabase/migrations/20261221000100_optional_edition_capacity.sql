begin;
-- No modificar las ediciones históricas al aplicar la migración.
alter table public.course_editions drop constraint edition_capacity_before_operation;

create or replace function public.icic_save_edition(p_id uuid,p_revision integer,p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  current_row public.course_editions%rowtype;
  v_course uuid:=nullif(p_payload->>'course_id','')::uuid;
  v_period date:=public.icic_parse_period(p_payload->>'period_month');
  v_start date:=nullif(p_payload->>'start_date','')::date;
  v_end date:=nullif(p_payload->>'end_date','')::date;
  v_label text:=btrim(p_payload->>'label');
  v_status text:=p_payload->>'status';
  v_min integer:=(p_payload->>'min_participants')::integer;
  v_base numeric:=nullif(p_payload->>'public_base','')::numeric;
  v_tax numeric:=coalesce(nullif(p_payload->>'public_tax','')::numeric,0);
begin
  if p_id is null or p_revision is null or p_revision<0 or p_payload is null
    or v_period is null or v_course is null or coalesce(length(v_label),0) not between 3 and 120
    or v_status is null or v_status not in ('borrador','finalizada','cancelada')
    or coalesce(p_payload->>'origin','') not in ('institucional','demanda')
    or coalesce(p_payload->>'modality','') not in ('','presencial','virtual','hibrida')
    or v_min is null or v_min not between 1 and 10000
    or length(p_payload->>'location')>300 or length(p_payload->>'syllabus')>12000 or length(p_payload->>'notes')>2000
    or (v_start is not null and date_trunc('month',v_start)::date<>v_period)
    or (v_end is not null and v_start is null) or v_end<v_start
    or v_base<0 or v_base>9999999999.99 or v_tax<0 or v_tax>9999999999.99
    or (v_base is null and v_tax<>0) then raise exception 'ICIC_INVALID_EDITION'; end if;
  if v_status='finalizada' and (v_start is null or v_end is null
    or v_end>(now() at time zone 'America/Mexico_City')::date) then raise exception 'ICIC_EDITION_NOT_FINISHED'; end if;
  if not exists(select 1 from public.courses where id=v_course) then raise exception 'ICIC_COURSE_NOT_FOUND'; end if;
  perform pg_advisory_xact_lock(hashtextextended('edition:'||p_id::text,0));
  select * into current_row from public.course_editions where id=p_id for update;
  if found then
    if p_revision=0 then
      if current_row.creation_payload=p_payload then return p_id; end if;
      raise exception 'ICIC_REQUEST_CHANGED';
    end if;
    if current_row.revision<>p_revision then raise exception 'ICIC_EDITION_CONFLICT'; end if;
    if current_row.status not in ('borrador','finalizada','cancelada') then raise exception 'ICIC_EDITION_WORKFLOW_REQUIRED'; end if;
    if current_row.course_id<>v_course then raise exception 'ICIC_EDITION_COURSE_IMMUTABLE'; end if;
    if current_row.period_month is distinct from v_period and
      (exists(select 1 from public.interests where edition_id=p_id)
       or exists(select 1 from public.enrollments where edition_id=p_id)) then raise exception 'ICIC_EDITION_PERIOD_IN_USE'; end if;
    if v_status='cancelada' and current_row.status<>'cancelada' and exists(
      select 1 from public.enrollments where edition_id=p_id and status in ('preinscrita','confirmada')) then
      raise exception 'ICIC_EDITION_HAS_ENROLLMENTS'; end if;
  elsif p_revision<>0 then raise exception 'ICIC_EDITION_NOT_FOUND';
  end if;
  if p_revision=0 then
    insert into public.course_editions(id,course_id,label,period_month,origin,status,start_date,end_date,
      modality,location,syllabus,min_participants,capacity,notes,creation_payload)
    values(p_id,v_course,v_label,v_period,p_payload->>'origin',v_status,v_start,v_end,
      nullif(p_payload->>'modality',''),nullif(btrim(p_payload->>'location'),''),nullif(btrim(p_payload->>'syllabus'),''),
      v_min,null,nullif(btrim(p_payload->>'notes'),''),p_payload);
  else
    update public.course_editions set label=v_label,period_month=v_period,origin=p_payload->>'origin',
      status=v_status,start_date=v_start,end_date=v_end,modality=nullif(p_payload->>'modality',''),
      location=nullif(btrim(p_payload->>'location'),''),syllabus=nullif(btrim(p_payload->>'syllabus'),''),
      min_participants=v_min,capacity=null,notes=nullif(btrim(p_payload->>'notes'),''),revision=revision+1
    where id=p_id;
  end if;
  if v_base is null then
    if exists(select 1 from public.enrollments e join public.edition_prices ep on ep.id=e.edition_price_id
      where ep.edition_id=p_id and ep.price_type='publico') then raise exception 'ICIC_EDITION_PRICE_IN_USE'; end if;
    delete from public.edition_prices where edition_id=p_id and price_type='publico';
  else
    insert into public.edition_prices(edition_id,price_type,base_amount,tax_amount,currency)
    values(p_id,'publico',v_base,v_tax,'MXN') on conflict(edition_id,price_type)
      do update set base_amount=excluded.base_amount,tax_amount=excluded.tax_amount,tax_mode='fixed',invoice_tax_rate=0;
  end if;
  return p_id;
end;
$$;

commit;
