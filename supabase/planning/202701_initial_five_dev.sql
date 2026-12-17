-- Carga administrativa autorizada: enero 2027, cinco de diez actividades. SOLO DEV igxhaubdnfdyfmogadkd.
-- Datos de planificación; no publica oferta, no inscribe personas y no envía comunicaciones.
-- Payload canónico compartido con data/planning/january-2027.json. Claves estables para reintentos.
begin;
do $$
declare
  data jsonb := $plan${
  "month": "2027-01-01",
  "courses": [
    {
      "course": {
        "id": "0a533ef6-ba64-4f34-8b64-a676a1322a0b",
        "title": "Análisis de Precios Unitarios",
        "slug": "analisis-de-precios-unitarios",
        "category": "Administración"
      },
      "edition_id": "741a7d0c-8d6e-47aa-9a33-f5494fdbcc42",
      "edition": {
        "course_id": "0a533ef6-ba64-4f34-8b64-a676a1322a0b",
        "label": "Enero 2027 · Grupo 1",
        "period_month": "2027-01-01",
        "origin": "institucional",
        "status": "borrador",
        "start_date": "2027-01-04",
        "end_date": "2027-01-08",
        "modality": "presencial",
        "location": "Aula 1",
        "location_confirmed": false,
        "activity_type": "curso",
        "facilitator_name": "Antonio de Loera",
        "facilitator_role": "instructor",
        "facilitator_status": "propuesto",
        "syllabus": "",
        "syllabus_delivery": "individual",
        "min_participants": 5,
        "capacity": null,
        "notes": "Programa inicial de enero de 2027: cinco actividades de la oferta de diez. Cupo máximo pendiente de confirmar.",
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
            "id": "f6a38133-60f4-4f30-b1b8-26384966a65a",
            "starts_local": "2027-01-04T16:00",
            "ends_local": "2027-01-04T20:00"
          },
          {
            "id": "b10036a3-0c51-4e08-8cf0-744539bc35e8",
            "starts_local": "2027-01-05T16:00",
            "ends_local": "2027-01-05T20:00"
          },
          {
            "id": "c89f8de5-042d-4b76-aedc-2a3181cf1a2b",
            "starts_local": "2027-01-06T16:00",
            "ends_local": "2027-01-06T20:00"
          },
          {
            "id": "ee82a713-138a-4d16-a930-f500c0219804",
            "starts_local": "2027-01-07T16:00",
            "ends_local": "2027-01-07T20:00"
          },
          {
            "id": "7da4cc20-7c63-4fb3-9f6e-1c77cdaebce3",
            "starts_local": "2027-01-08T16:00",
            "ends_local": "2027-01-08T20:00"
          }
        ]
      }
    },
    {
      "course": {
        "id": "0edc34b5-ac0b-4ec3-a5f5-3c468819d6a9",
        "title": "Tablaroca",
        "slug": "tablaroca",
        "category": "Construcción"
      },
      "edition_id": "a03c79b3-0f8d-42c1-9fa4-ce754387c479",
      "edition": {
        "course_id": "0edc34b5-ac0b-4ec3-a5f5-3c468819d6a9",
        "label": "Enero 2027 · Grupo 1",
        "period_month": "2027-01-01",
        "origin": "institucional",
        "status": "borrador",
        "start_date": "2027-01-14",
        "end_date": "2027-01-20",
        "modality": "presencial",
        "location": "Aula 3",
        "location_confirmed": false,
        "activity_type": "curso",
        "facilitator_name": "",
        "facilitator_role": "instructor",
        "facilitator_status": "pendiente",
        "syllabus": "",
        "syllabus_delivery": "individual",
        "min_participants": 5,
        "capacity": null,
        "notes": "Programa inicial de enero de 2027: cinco actividades de la oferta de diez. Cupo máximo pendiente de confirmar.",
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
            "id": "0d181144-1807-41e5-b641-fa701a1f3375",
            "starts_local": "2027-01-14T16:30",
            "ends_local": "2027-01-14T20:30"
          },
          {
            "id": "3adc27f1-117e-4e70-8ba5-c537faf2a15b",
            "starts_local": "2027-01-15T16:30",
            "ends_local": "2027-01-15T20:30"
          },
          {
            "id": "8d021ea2-554d-4485-b245-9fa0a9debb6c",
            "starts_local": "2027-01-18T16:30",
            "ends_local": "2027-01-18T20:30"
          },
          {
            "id": "3ab67afe-3ab5-4249-941f-5c4119e0b242",
            "starts_local": "2027-01-19T16:30",
            "ends_local": "2027-01-19T20:30"
          },
          {
            "id": "dbd4b74d-c41c-4b7f-bab1-2aaee5f11687",
            "starts_local": "2027-01-20T16:30",
            "ends_local": "2027-01-20T20:30"
          }
        ]
      }
    },
    {
      "course": {
        "id": "23d357a7-bbcd-4445-adb7-b94232537944",
        "title": "Reforma Fiscal 2027",
        "slug": "reforma-fiscal-2027",
        "category": "Fiscal"
      },
      "edition_id": "437c8cf3-8eb2-4c8d-a407-6ccd8a16bc71",
      "edition": {
        "course_id": "23d357a7-bbcd-4445-adb7-b94232537944",
        "label": "Enero 2027 · Grupo 1",
        "period_month": "2027-01-01",
        "origin": "institucional",
        "status": "borrador",
        "start_date": "2027-01-20",
        "end_date": "2027-01-20",
        "modality": "presencial",
        "location": "Salón de Usos Múltiples",
        "location_confirmed": false,
        "activity_type": "charla",
        "facilitator_name": "Vega Guerrero",
        "facilitator_role": "ponentes",
        "facilitator_status": "propuesto",
        "syllabus": "",
        "syllabus_delivery": "individual",
        "min_participants": 10,
        "capacity": null,
        "notes": "Programa inicial de enero de 2027: cinco actividades de la oferta de diez. Cupo máximo pendiente de confirmar.",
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
            "id": "fc95be8e-4b41-4c04-9229-0e1f34a97dce",
            "starts_local": "2027-01-20T16:30",
            "ends_local": "2027-01-20T18:30"
          }
        ]
      }
    },
    {
      "course": {
        "id": "5a748285-6146-48b9-b98a-370f62392183",
        "title": "Integración de Expedientes y Propuestas Técnicas",
        "slug": "integracion-de-expedientes-y-propuestas-tecnicas",
        "category": "Licitaciones"
      },
      "edition_id": "1b4d0058-e5a9-4bb5-98c3-c78e7ce8db6f",
      "edition": {
        "course_id": "5a748285-6146-48b9-b98a-370f62392183",
        "label": "Enero 2027 · Grupo 1",
        "period_month": "2027-01-01",
        "origin": "institucional",
        "status": "borrador",
        "start_date": "2027-01-18",
        "end_date": "2027-01-26",
        "modality": "presencial",
        "location": "Aula 2",
        "location_confirmed": false,
        "activity_type": "curso",
        "facilitator_name": "",
        "facilitator_role": "instructor",
        "facilitator_status": "pendiente",
        "syllabus": "",
        "syllabus_delivery": "individual",
        "min_participants": 5,
        "capacity": null,
        "notes": "Programa inicial de enero de 2027: cinco actividades de la oferta de diez. Cupo máximo pendiente de confirmar.",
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
            "id": "5f9f0aac-d006-4bc7-b5cd-b5327f1adbbc",
            "starts_local": "2027-01-18T16:00",
            "ends_local": "2027-01-18T20:00"
          },
          {
            "id": "40bda4da-4243-4a2d-9a7f-f197cbabb156",
            "starts_local": "2027-01-20T16:00",
            "ends_local": "2027-01-20T20:00"
          },
          {
            "id": "3d95d322-103a-416a-9f43-e9bd45787d3f",
            "starts_local": "2027-01-22T16:00",
            "ends_local": "2027-01-22T20:00"
          },
          {
            "id": "7b4df4cc-a23e-4ac0-8a78-73bc3fc39d97",
            "starts_local": "2027-01-25T16:00",
            "ends_local": "2027-01-25T20:00"
          },
          {
            "id": "8906da2d-04c4-4f46-9e35-0927664987c7",
            "starts_local": "2027-01-26T16:00",
            "ends_local": "2027-01-26T20:00"
          }
        ]
      }
    },
    {
      "course": {
        "id": "1bbfd01f-89a5-4312-9e7a-83cf6c415298",
        "title": "Formación de Auditores en Base a la Norma ISO 14001:2015 Rubro ambiental y Seguridad Industrial y de Construcción",
        "slug": "formacion-auditores-iso-14001-2015-ambiental-seguridad",
        "category": "Normas y seguridad"
      },
      "edition_id": "5155389e-0254-4ac1-abb5-0cf1a27405ef",
      "edition": {
        "course_id": "1bbfd01f-89a5-4312-9e7a-83cf6c415298",
        "label": "Enero 2027 · Grupo 1",
        "period_month": "2027-01-01",
        "origin": "institucional",
        "status": "borrador",
        "start_date": "2027-01-11",
        "end_date": "2027-01-12",
        "modality": "presencial",
        "location": "Aula 2",
        "location_confirmed": false,
        "activity_type": "curso",
        "facilitator_name": "",
        "facilitator_role": "instructor",
        "facilitator_status": "pendiente",
        "syllabus": "",
        "syllabus_delivery": "individual",
        "min_participants": 5,
        "capacity": null,
        "notes": "Programa inicial de enero de 2027: cinco actividades de la oferta de diez. Cupo máximo pendiente de confirmar.",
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
            "id": "a632d186-11a1-4609-84b7-383aa6275019",
            "starts_local": "2027-01-11T16:00",
            "ends_local": "2027-01-11T20:00"
          },
          {
            "id": "1aa04306-5989-4344-9776-ed8b81dd2bf3",
            "starts_local": "2027-01-12T16:00",
            "ends_local": "2027-01-12T20:00"
          }
        ]
      }
    }
  ]
}$plan$::jsonb;
  item jsonb; v_course uuid; v_plan uuid; v_id uuid; v_matches integer; v_payload jsonb;
begin
  perform pg_advisory_xact_lock(hashtextextended('icic-january-2027-initial-five',0));
  insert into public.monthly_plans(month)values((data->>'month')::date)on conflict(month)do nothing;
  select id into v_plan from public.monthly_plans where month=(data->>'month')::date;
  for item in select * from jsonb_array_elements(data->'courses') loop
    select count(*),min(id::text)::uuid into v_matches,v_course from public.courses
      where public.icic_normalize_topic(title)=public.icic_normalize_topic(item->'course'->>'title');
    if v_matches>1 then raise exception 'PLAN: hay cursos duplicados; revisar antes de cargar';end if;
    if v_matches=0 then
      insert into public.courses(id,title,slug,category,active)
        values((item->'course'->>'id')::uuid,item->'course'->>'title',item->'course'->>'slug',item->'course'->>'category',true)
      on conflict(slug)do nothing returning id into v_course;
      if v_course is null then
        select id into v_course from public.courses where slug=item->'course'->>'slug'
          and public.icic_normalize_topic(title)=public.icic_normalize_topic(item->'course'->>'title');
        if v_course is null then raise exception 'PLAN: identificador de curso ocupado; revisar';end if;
      end if;
    end if;
    v_id:=(item->>'edition_id')::uuid;
    if exists(select 1 from public.course_editions where course_id=v_course and period_month=(data->>'month')::date
      and public.icic_normalize_topic(label)=public.icic_normalize_topic(item->'edition'->>'label') and id<>v_id) then
      raise exception 'PLAN: existe otra edición equivalente; revisar antes de cargar';end if;
    v_payload:=item->'edition'||jsonb_build_object('course_id',v_course,'plan_id',v_plan);
    perform public.icic_save_edition_program(v_id,0,v_payload);
  end loop;
end;
$$;
commit;
select 'Cinco actividades de enero 2027 cargadas en DEV; 18 sesiones; cupos por confirmar.' as result;
