-- Programación administrativa con sesiones y tarifas. Publicación continúa en flujo separado.
begin;
alter table public.course_editions
  alter column capacity drop not null,
  add column activity_type text not null default 'curso' check(activity_type in ('curso','charla')),
  add column facilitator_name text check(length(facilitator_name)<=160),
  add column facilitator_role text not null default 'instructor' check(facilitator_role in ('instructor','ponentes')),
  add column facilitator_status text not null default 'pendiente' check(facilitator_status in ('pendiente','propuesto','confirmado')),
  add column location_confirmed boolean not null default false,
  add column syllabus_delivery text not null default 'pendiente' check(syllabus_delivery in ('pendiente','incluido','individual')),
  add constraint edition_capacity_before_operation check(status in ('borrador','cancelada') or capacity is not null);
alter table public.edition_prices
  add column tax_mode text not null default 'fixed' check(tax_mode in ('fixed','invoice_optional')),
  add column invoice_tax_rate numeric(5,2) not null default 0 check(invoice_tax_rate between 0 and 100),
  add constraint edition_invoice_tax_policy check(
    (tax_mode='fixed' and invoice_tax_rate=0)
    or (tax_mode='invoice_optional' and price_type='publico' and tax_amount=0 and invoice_tax_rate>0));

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
  v_capacity integer:=(p_payload->>'capacity')::integer;
  v_min integer:=(p_payload->>'min_participants')::integer;
  v_base numeric:=nullif(p_payload->>'public_base','')::numeric;
  v_tax numeric:=coalesce(nullif(p_payload->>'public_tax','')::numeric,0);
begin
  if p_id is null or p_revision is null or p_revision<0 or p_payload is null
    or v_period is null or v_course is null or coalesce(length(v_label),0) not between 3 and 120
    or v_status is null or v_status not in ('borrador','finalizada','cancelada')
    or coalesce(p_payload->>'origin','') not in ('institucional','demanda')
    or coalesce(p_payload->>'modality','') not in ('','presencial','virtual','hibrida')
    or (v_capacity is null and v_status not in ('borrador','cancelada')) or v_min is null or v_min<1 or v_capacity<v_min or v_capacity>10000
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
  if coalesce(v_capacity,0)<(select count(*) from public.enrollments where edition_id=p_id and status='confirmada') then
    raise exception 'ICIC_EDITION_CAPACITY'; end if;
  if p_revision=0 then
    insert into public.course_editions(id,course_id,label,period_month,origin,status,start_date,end_date,
      modality,location,syllabus,min_participants,capacity,notes,creation_payload)
    values(p_id,v_course,v_label,v_period,p_payload->>'origin',v_status,v_start,v_end,
      nullif(p_payload->>'modality',''),nullif(btrim(p_payload->>'location'),''),nullif(btrim(p_payload->>'syllabus'),''),
      v_min,v_capacity,nullif(btrim(p_payload->>'notes'),''),p_payload);
  else
    update public.course_editions set label=v_label,period_month=v_period,origin=p_payload->>'origin',
      status=v_status,start_date=v_start,end_date=v_end,modality=nullif(p_payload->>'modality',''),
      location=nullif(btrim(p_payload->>'location'),''),syllabus=nullif(btrim(p_payload->>'syllabus'),''),
      min_participants=v_min,capacity=v_capacity,notes=nullif(btrim(p_payload->>'notes'),''),revision=revision+1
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

create function public.icic_save_edition_program(p_id uuid,p_revision integer,p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_row public.course_editions%rowtype;v_prices jsonb:=p_payload->'prices';v_sessions jsonb:=p_payload->'sessions';
  v_price jsonb;v_session jsonb;v_type text;v_mode text;v_base numeric;v_tax numeric;v_rate numeric;
  v_session_id uuid;v_start timestamptz;v_end timestamptz;v_plan uuid;
begin
  if p_id is null or p_payload is null then raise exception 'ICIC_INVALID_EDITION';end if;
  perform pg_advisory_xact_lock(hashtextextended('edition:'||p_id::text,0));
  select * into v_row from public.course_editions where id=p_id for update;
  if found and p_revision=0 then
    if v_row.creation_payload=p_payload then return p_id;end if;
    raise exception 'ICIC_REQUEST_CHANGED';
  end if;
  if coalesce(p_payload->>'activity_type','curso') not in ('curso','charla')
    or coalesce(p_payload->>'syllabus_delivery','pendiente') not in ('pendiente','incluido','individual')
    or (p_payload->>'syllabus_delivery'='incluido' and nullif(btrim(p_payload->>'syllabus'),'') is null)
    or coalesce(p_payload->>'facilitator_role','instructor') not in ('instructor','ponentes')
    or coalesce(p_payload->>'facilitator_status','pendiente') not in ('pendiente','propuesto','confirmado')
    or length(p_payload->>'facilitator_name')>160
    or (coalesce(p_payload->>'facilitator_status','pendiente')<>'pendiente' and nullif(btrim(p_payload->>'facilitator_name'),'') is null)
    or (coalesce((p_payload->>'location_confirmed')::boolean,false) and nullif(btrim(p_payload->>'location'),'') is null)
    or jsonb_typeof(v_prices) is distinct from 'array' or jsonb_array_length(v_prices)>3
    or jsonb_typeof(v_sessions) is distinct from 'array' or jsonb_array_length(v_sessions)>100 then
    raise exception 'ICIC_INVALID_PROGRAM';end if;
  if (select count(*) from jsonb_array_elements(v_prices))<>(select count(distinct x->>'price_type') from jsonb_array_elements(v_prices) x)
    or (select count(*) from jsonb_array_elements(v_sessions))<>(select count(distinct x->>'id') from jsonb_array_elements(v_sessions) x) then
    raise exception 'ICIC_INVALID_PROGRAM';end if;
  v_plan:=case when p_payload?'plan_id' then nullif(p_payload->>'plan_id','')::uuid else v_row.plan_id end;
  if v_plan is not null and not exists(select 1 from public.monthly_plans where id=v_plan and month=public.icic_parse_period(p_payload->>'period_month')) then
    raise exception 'ICIC_PLAN_PERIOD_MISMATCH';end if;
  for v_price in select * from jsonb_array_elements(v_prices) loop
    v_type:=v_price->>'price_type';v_mode:=v_price->>'tax_mode';
    v_base:=(v_price->>'base_amount')::numeric;v_tax:=(v_price->>'tax_amount')::numeric;v_rate:=(v_price->>'invoice_tax_rate')::numeric;
    if v_type is null or v_type not in ('afiliado','publico','estudiante') or v_mode is null or v_mode not in ('fixed','invoice_optional')
      or v_base is null or v_base<0 or v_base>9999999999.99 or scale(v_base)>2
      or v_tax is null or v_tax<0 or v_tax>9999999999.99 or scale(v_tax)>2
      or v_rate is null or v_rate<0 or v_rate>100 or scale(v_rate)>2
      or (v_mode='fixed' and v_rate<>0)
      or (v_mode='invoice_optional' and (v_type<>'publico' or v_tax<>0 or v_rate=0)) then raise exception 'ICIC_INVALID_PRICE';end if;
    if v_type='publico' and (v_base is distinct from nullif(p_payload->>'public_base','')::numeric
      or v_tax is distinct from coalesce(nullif(p_payload->>'public_tax','')::numeric,0)) then raise exception 'ICIC_INVALID_PRICE';end if;
    if exists(select 1 from public.edition_prices p join public.enrollments e on e.edition_price_id=p.id
      where p.edition_id=p_id and p.price_type=v_type and
      (p.base_amount<>v_base or p.tax_amount<>v_tax or p.tax_mode<>v_mode or p.invoice_tax_rate<>v_rate)) then
      raise exception 'ICIC_EDITION_PRICE_IN_USE';end if;
  end loop;
  if nullif(p_payload->>'public_base','') is not null and not exists(select 1 from jsonb_array_elements(v_prices) p where p->>'price_type'='publico') then
    raise exception 'ICIC_INVALID_PRICE';end if;
  -- Sesiones en la zona del centro de capacitación; el navegador no decide su zona.
  for v_session in select * from jsonb_array_elements(v_sessions) loop
    v_session_id:=(v_session->>'id')::uuid;
    if v_session_id is null or coalesce(v_session->>'starts_local','') !~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}$'
      or coalesce(v_session->>'ends_local','') !~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}$' then raise exception 'ICIC_INVALID_SESSION';end if;
    v_start:=(v_session->>'starts_local')::timestamp at time zone 'America/Mexico_City';
    v_end:=(v_session->>'ends_local')::timestamp at time zone 'America/Mexico_City';
    if v_end<=v_start or nullif(p_payload->>'start_date','') is null or nullif(p_payload->>'end_date','') is null
      or (v_start at time zone 'America/Mexico_City')::date<(p_payload->>'start_date')::date
      or (v_end at time zone 'America/Mexico_City')::date>(p_payload->>'end_date')::date
      or exists(select 1 from public.edition_sessions where id=v_session_id and edition_id<>p_id) then raise exception 'ICIC_INVALID_SESSION';end if;
  end loop;
  if exists(select 1 from jsonb_array_elements(v_sessions) a cross join jsonb_array_elements(v_sessions) b
    where a->>'id'<b->>'id' and (a->>'starts_local')::timestamp<(b->>'ends_local')::timestamp
      and (b->>'starts_local')::timestamp<(a->>'ends_local')::timestamp) then raise exception 'ICIC_OVERLAPPING_SESSIONS';end if;
  if exists(select 1 from public.enrollments where edition_id=p_id) and (
    exists(select s.id,s.starts_at,s.ends_at from public.edition_sessions s where s.edition_id=p_id
      except select (x->>'id')::uuid,(x->>'starts_local')::timestamp at time zone 'America/Mexico_City',(x->>'ends_local')::timestamp at time zone 'America/Mexico_City' from jsonb_array_elements(v_sessions) x)
    or exists(select (x->>'id')::uuid,(x->>'starts_local')::timestamp at time zone 'America/Mexico_City',(x->>'ends_local')::timestamp at time zone 'America/Mexico_City' from jsonb_array_elements(v_sessions) x
      except select s.id,s.starts_at,s.ends_at from public.edition_sessions s where s.edition_id=p_id)
  ) then raise exception 'ICIC_SESSION_IN_USE';end if;
  perform public.icic_save_edition(p_id,p_revision,p_payload);
  update public.course_editions set
    activity_type=coalesce(p_payload->>'activity_type','curso'),facilitator_name=nullif(btrim(p_payload->>'facilitator_name'),''),
    facilitator_role=coalesce(p_payload->>'facilitator_role','instructor'),facilitator_status=coalesce(p_payload->>'facilitator_status','pendiente'),
    location_confirmed=coalesce((p_payload->>'location_confirmed')::boolean,false),plan_id=v_plan,
    syllabus_delivery=coalesce(p_payload->>'syllabus_delivery','pendiente')
  where id=p_id;
  if exists(select 1 from public.edition_prices p join public.enrollments e on e.edition_price_id=p.id
    where p.edition_id=p_id and p.price_type in ('afiliado','publico','estudiante') and not exists(
      select 1 from jsonb_array_elements(v_prices) x where x->>'price_type'=p.price_type)) then raise exception 'ICIC_EDITION_PRICE_IN_USE';end if;
  delete from public.edition_prices p where p.edition_id=p_id and p.price_type in ('afiliado','publico','estudiante')
    and not exists(select 1 from jsonb_array_elements(v_prices) x where x->>'price_type'=p.price_type);
  for v_price in select * from jsonb_array_elements(v_prices) loop
    insert into public.edition_prices(edition_id,price_type,base_amount,tax_amount,currency,tax_mode,invoice_tax_rate)
      values(p_id,v_price->>'price_type',(v_price->>'base_amount')::numeric,(v_price->>'tax_amount')::numeric,'MXN',v_price->>'tax_mode',(v_price->>'invoice_tax_rate')::numeric)
    on conflict(edition_id,price_type) do update set base_amount=excluded.base_amount,tax_amount=excluded.tax_amount,
      tax_mode=excluded.tax_mode,invoice_tax_rate=excluded.invoice_tax_rate;
  end loop;
  delete from public.edition_sessions s where s.edition_id=p_id and not exists(
    select 1 from jsonb_array_elements(v_sessions) x where (x->>'id')::uuid=s.id);
  for v_session in select * from jsonb_array_elements(v_sessions) loop
    insert into public.edition_sessions(id,edition_id,starts_at,ends_at)
      values((v_session->>'id')::uuid,p_id,(v_session->>'starts_local')::timestamp at time zone 'America/Mexico_City',
        (v_session->>'ends_local')::timestamp at time zone 'America/Mexico_City')
    on conflict(id) do update set starts_at=excluded.starts_at,ends_at=excluded.ends_at
      where public.edition_sessions.edition_id=excluded.edition_id;
    if not found then raise exception 'ICIC_INVALID_SESSION';end if;
  end loop;
  return p_id;
end;
$$;
revoke all on function public.icic_save_edition_program(uuid,integer,jsonb) from public,anon,authenticated;
grant execute on function public.icic_save_edition_program(uuid,integer,jsonb) to service_role;
notify pgrst, 'reload schema';
commit;

