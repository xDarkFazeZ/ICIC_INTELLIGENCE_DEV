-- Cuatro actividades adicionales. SOLO DEV igxhaubdnfdyfmogadkd.
-- Inserción atómica con IDs estables. No modifica el lote inicial.
-- Los borradores se habilitan únicamente para registrar interés, sin aprobación/publicación.
begin;
do $$
declare data jsonb := $plan${
  "month": "2027-01-01",
  "courses": [
    {
      "course": {
        "id": "2e31b17e-a30f-47af-ac1b-7d859fc37681",
        "title": "Valuación Inmobiliaria",
        "slug": "valuacion-inmobiliaria",
        "category": "Valuación",
        "level": ""
      },
      "edition_id": "a409c4ce-1c59-4171-97d2-5b0e4f6726da",
      "edition": {
        "course_id": "2e31b17e-a30f-47af-ac1b-7d859fc37681",
        "label": "Enero 2027 · Grupo 1",
        "period_month": "2027-01-01",
        "origin": "institucional",
        "status": "borrador",
        "start_date": "2027-01-18",
        "end_date": "2027-01-22",
        "modality": "presencial",
        "location": "",
        "location_confirmed": false,
        "activity_type": "curso",
        "facilitator_name": "",
        "facilitator_role": "instructor",
        "facilitator_status": "pendiente",
        "syllabus": "",
        "syllabus_delivery": "individual",
        "min_participants": 5,
        "capacity": null,
        "notes": "Oferta adicional de enero de 2027. Instructor, ubicación y cupo máximo por confirmar.",
        "public_base": "2300",
        "public_tax": "0",
        "prices": [
          {
            "price_type": "afiliado",
            "base_amount": "1800",
            "tax_amount": "0",
            "tax_mode": "fixed",
            "invoice_tax_rate": "0"
          },
          {
            "price_type": "publico",
            "base_amount": "2300",
            "tax_amount": "0",
            "tax_mode": "invoice_optional",
            "invoice_tax_rate": "16"
          },
          {
            "price_type": "estudiante",
            "base_amount": "1300",
            "tax_amount": "0",
            "tax_mode": "fixed",
            "invoice_tax_rate": "0"
          }
        ],
        "sessions": [
          {
            "id": "35760188-b6d2-4d2e-8111-1c26b5420b5d",
            "starts_local": "2027-01-18T16:00",
            "ends_local": "2027-01-18T20:00"
          },
          {
            "id": "af4e4b1d-2ed6-432a-a98b-2fccfea322f3",
            "starts_local": "2027-01-19T16:00",
            "ends_local": "2027-01-19T20:00"
          },
          {
            "id": "53c1cc3d-bdb0-4246-9b70-5fce090651af",
            "starts_local": "2027-01-20T16:00",
            "ends_local": "2027-01-20T20:00"
          },
          {
            "id": "9ac579ac-f068-4c63-8d58-a8ef6733e265",
            "starts_local": "2027-01-21T16:00",
            "ends_local": "2027-01-21T20:00"
          },
          {
            "id": "f4aebf2d-78fb-4871-b9be-1bdcc0310071",
            "starts_local": "2027-01-22T16:00",
            "ends_local": "2027-01-22T20:00"
          }
        ]
      }
    },
    {
      "course": {
        "id": "98afdeae-48af-406a-81ca-9b528bccafb8",
        "title": "AutoCAD y Civil 3D Nivel 1",
        "slug": "autocad-y-civil-3d-nivel-1",
        "category": "Software",
        "level": "Nivel 1"
      },
      "edition_id": "8d45ddef-b411-4370-b154-6fc8c5660d17",
      "edition": {
        "course_id": "98afdeae-48af-406a-81ca-9b528bccafb8",
        "label": "Enero 2027 · Grupo 1",
        "period_month": "2027-01-01",
        "origin": "institucional",
        "status": "borrador",
        "start_date": "2027-01-25",
        "end_date": "2027-01-29",
        "modality": "virtual",
        "location": "Zoom",
        "location_confirmed": false,
        "activity_type": "curso",
        "facilitator_name": "",
        "facilitator_role": "instructor",
        "facilitator_status": "pendiente",
        "syllabus": "",
        "syllabus_delivery": "individual",
        "min_participants": 5,
        "capacity": null,
        "notes": "Oferta adicional de enero de 2027. Instructor, ubicación y cupo máximo por confirmar. Sesiones por Zoom; enlace por confirmar.",
        "public_base": "5265",
        "public_tax": "0",
        "prices": [
          {
            "price_type": "afiliado",
            "base_amount": "3900",
            "tax_amount": "0",
            "tax_mode": "fixed",
            "invoice_tax_rate": "0"
          },
          {
            "price_type": "publico",
            "base_amount": "5265",
            "tax_amount": "0",
            "tax_mode": "invoice_optional",
            "invoice_tax_rate": "16"
          },
          {
            "price_type": "estudiante",
            "base_amount": "4582.50",
            "tax_amount": "0",
            "tax_mode": "fixed",
            "invoice_tax_rate": "0"
          }
        ],
        "sessions": [
          {
            "id": "24c44ba7-8f24-45f7-8554-7e7e8868cd1f",
            "starts_local": "2027-01-25T09:00",
            "ends_local": "2027-01-25T14:00"
          },
          {
            "id": "3d775938-a947-4466-b816-6f417eb80221",
            "starts_local": "2027-01-26T09:00",
            "ends_local": "2027-01-26T14:00"
          },
          {
            "id": "b12acac7-04b0-4d8b-a169-97402780efda",
            "starts_local": "2027-01-27T09:00",
            "ends_local": "2027-01-27T14:00"
          },
          {
            "id": "dd127f67-cf64-4d8a-a674-94cf1c1efb26",
            "starts_local": "2027-01-28T09:00",
            "ends_local": "2027-01-28T14:00"
          },
          {
            "id": "8aabb4a7-8466-4d09-92d8-9526498e53a1",
            "starts_local": "2027-01-29T09:00",
            "ends_local": "2027-01-29T14:00"
          }
        ]
      }
    },
    {
      "course": {
        "id": "993015c1-093f-4d4c-a89c-8f9b638dc061",
        "title": "Arranca tu Emprendimiento con IA",
        "slug": "arranca-tu-emprendimiento-con-ia",
        "category": "Emprendimiento",
        "level": ""
      },
      "edition_id": "34826f59-132e-4131-a951-713f1f89e058",
      "edition": {
        "course_id": "993015c1-093f-4d4c-a89c-8f9b638dc061",
        "label": "Enero 2027 · Grupo 1",
        "period_month": "2027-01-01",
        "origin": "institucional",
        "status": "borrador",
        "start_date": "2027-01-20",
        "end_date": "2027-01-20",
        "modality": "presencial",
        "location": "",
        "location_confirmed": false,
        "activity_type": "charla",
        "facilitator_name": "",
        "facilitator_role": "ponentes",
        "facilitator_status": "pendiente",
        "syllabus": "",
        "syllabus_delivery": "individual",
        "min_participants": 10,
        "capacity": null,
        "notes": "Oferta adicional de enero de 2027. Instructor, ubicación y cupo máximo por confirmar.",
        "public_base": "0",
        "public_tax": "0",
        "prices": [
          {
            "price_type": "afiliado",
            "base_amount": "0",
            "tax_amount": "0",
            "tax_mode": "fixed",
            "invoice_tax_rate": "0"
          },
          {
            "price_type": "publico",
            "base_amount": "0",
            "tax_amount": "0",
            "tax_mode": "fixed",
            "invoice_tax_rate": "0"
          },
          {
            "price_type": "estudiante",
            "base_amount": "0",
            "tax_amount": "0",
            "tax_mode": "fixed",
            "invoice_tax_rate": "0"
          }
        ],
        "sessions": [
          {
            "id": "fa69de0c-9468-4fdd-a6fe-f7c896cdc16c",
            "starts_local": "2027-01-20T16:30",
            "ends_local": "2027-01-20T18:30"
          }
        ]
      }
    },
    {
      "course": {
        "id": "890b40b4-2deb-4626-8d08-c01bb51710f2",
        "title": "BIM Essentials",
        "slug": "bim-essentials",
        "category": "BIM",
        "level": ""
      },
      "edition_id": "97d85666-1fac-41b6-80b1-d68df8d5a264",
      "edition": {
        "course_id": "890b40b4-2deb-4626-8d08-c01bb51710f2",
        "label": "Enero 2027 · Grupo 1",
        "period_month": "2027-01-01",
        "origin": "institucional",
        "status": "borrador",
        "start_date": "2027-01-18",
        "end_date": "2027-01-22",
        "modality": "virtual",
        "location": "Zoom",
        "location_confirmed": false,
        "activity_type": "curso",
        "facilitator_name": "",
        "facilitator_role": "instructor",
        "facilitator_status": "pendiente",
        "syllabus": "",
        "syllabus_delivery": "individual",
        "min_participants": 5,
        "capacity": null,
        "notes": "Oferta adicional de enero de 2027. Instructor, ubicación y cupo máximo por confirmar. Sesiones por Zoom; enlace por confirmar.",
        "public_base": "2600",
        "public_tax": "0",
        "prices": [
          {
            "price_type": "afiliado",
            "base_amount": "2000",
            "tax_amount": "0",
            "tax_mode": "fixed",
            "invoice_tax_rate": "0"
          },
          {
            "price_type": "publico",
            "base_amount": "2600",
            "tax_amount": "0",
            "tax_mode": "invoice_optional",
            "invoice_tax_rate": "16"
          },
          {
            "price_type": "estudiante",
            "base_amount": "1800",
            "tax_amount": "0",
            "tax_mode": "fixed",
            "invoice_tax_rate": "0"
          }
        ],
        "sessions": [
          {
            "id": "42a42957-edee-407b-ac80-475ea4bb8db0",
            "starts_local": "2027-01-18T16:00",
            "ends_local": "2027-01-18T20:00"
          },
          {
            "id": "3aca9c39-8dc5-472e-955c-2c03a75e3fec",
            "starts_local": "2027-01-19T16:00",
            "ends_local": "2027-01-19T20:00"
          },
          {
            "id": "150eb8f3-dafe-4714-a6e3-50458746930c",
            "starts_local": "2027-01-20T16:00",
            "ends_local": "2027-01-20T20:00"
          },
          {
            "id": "4b5441f8-b37b-47d4-8bc0-5cc6f12ec8d2",
            "starts_local": "2027-01-21T16:00",
            "ends_local": "2027-01-21T20:00"
          },
          {
            "id": "b5911379-3558-4675-bb5e-7ac73f44f7c6",
            "starts_local": "2027-01-22T16:00",
            "ends_local": "2027-01-22T20:00"
          }
        ]
      }
    }
  ]
}$plan$::jsonb;
item jsonb; v_course uuid; v_plan uuid; v_id uuid; v_matches integer; v_payload jsonb; v_new boolean;
begin
  perform pg_advisory_xact_lock(hashtextextended('icic-january-2027-additional-four',0));
  select id into v_plan from public.monthly_plans where month=(data->>'month')::date;
  if v_plan is null then raise exception 'PLAN: falta el plan mensual de enero'; end if;
  for item in select * from jsonb_array_elements(data->'courses') loop
    select count(*),min(id::text)::uuid into v_matches,v_course from public.courses
      where public.icic_normalize_topic(title)=public.icic_normalize_topic(item->'course'->>'title');
    if v_matches>1 then raise exception 'PLAN: hay cursos homónimos; revisar'; end if;
    if v_matches=0 then
      insert into public.courses(id,title,slug,category,level,active)
        values((item->'course'->>'id')::uuid,item->'course'->>'title',item->'course'->>'slug',item->'course'->>'category',nullif(item->'course'->>'level',''),true)
        returning id into v_course;
    elsif v_course<>(item->'course'->>'id')::uuid then
      raise exception 'PLAN: ya existe otro curso con este nombre; revisar antes de cargar';
    end if;
    if not exists(select 1 from public.courses where id=v_course and active and archived_at is null)
      then raise exception 'PLAN: el curso existe pero no está activo'; end if;
    v_id:=(item->>'edition_id')::uuid;
    if exists(select 1 from public.course_editions where course_id=v_course and period_month=(data->>'month')::date and id<>v_id)
      then raise exception 'PLAN: existe otra edición para este periodo; revisar'; end if;
    v_payload:=item->'edition'||jsonb_build_object('course_id',v_course,'plan_id',v_plan);
    v_new:=not exists(select 1 from public.course_editions where id=v_id);
    perform public.icic_save_edition_program(v_id,0,v_payload);
    -- Solo el alta inicial habilita interés; un reintento nunca vuelve a habilitar una oferta retirada.
    if v_new then
      update public.course_editions set portal_interest_enabled=true where id=v_id and archived_at is null;
    end if;
  end loop;
end;
$$;
commit;
select 'Cuatro actividades adicionales: 16 sesiones y 67 horas; borradores con registro de interés.' as result;
