-- Tarifas finales sin impuesto fijo adicional; IVA condicional solo para público con factura.
begin;
create or replace function public.icic_save_edition_program(p_id uuid,p_revision integer,p_payload jsonb)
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
      or v_tax is null or v_tax<>0 or v_tax>9999999999.99 or scale(v_tax)>2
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
notify pgrst, 'reload schema';
commit;

