-- ICIC Intelligence | v0.2 -> modelo inicial v0.3
-- Desarrollo solamente. No contiene datos reales ni credenciales.
-- Acceso cerrado por defecto: implementar servicios y autorización antes de publicar.
begin;

create table public.staff_profiles (
  id uuid primary key references auth.users(id) on delete restrict,
  full_name text not null,
  role text not null check (role in ('admin','capacitacion','asistente','contabilidad','gerencia')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  affiliation text not null check (affiliation in ('afiliada','no_afiliada')),
  location text,
  created_at timestamptz not null default now()
);
create table public.people (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text,
  phone_e164 text check (phone_e164 is null or phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  profession text,
  employment text check (employment in ('independiente','empleado','otro')),
  created_at timestamptz not null default now()
);
-- A contact may represent several companies; shared email/phone are not unique identifiers.
create index people_email_idx on public.people (lower(email));
create index people_phone_idx on public.people (phone_e164);
create table public.company_contacts (
  company_id uuid not null references public.companies(id),
  person_id uuid not null references public.people(id),
  is_primary boolean not null default false,
  primary key (company_id,person_id)
);
create table public.contact_consents (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people(id),
  channel text not null check(channel in ('email','whatsapp')),
  granted boolean not null,
  source text not null,
  notice_version text not null,
  occurred_at timestamptz not null default now()
);
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  category text,
  level text,
  description text,
  syllabus text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.instructors (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null unique references public.people(id),
  specialty text,
  active boolean not null default true
);
create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  location text,
  capacity integer check(capacity > 0),
  active boolean not null default true
);
create table public.monthly_plans (
  id uuid primary key default gen_random_uuid(),
  month date not null unique check(extract(day from month)=1),
  institutional_target integer not null default 5 check(institutional_target >= 0),
  demand_target integer not null default 5 check(demand_target >= 0),
  status text not null default 'borrador' check(status in ('borrador','aprobado','publicado','cerrado')),
  created_by uuid references public.staff_profiles(id),
  approved_by uuid references public.staff_profiles(id),
  approved_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.course_editions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id),
  plan_id uuid references public.monthly_plans(id),
  instructor_id uuid references public.instructors(id),
  origin text not null check(origin in ('institucional','demanda','empresarial')),
  company_id uuid references public.companies(id),
  visibility text not null default 'publica' check(visibility in ('publica','privada')),
  status text not null default 'borrador' check(status in ('borrador','aprobada','publicada','en_curso','finalizada','cancelada','reprogramada')),
  start_date date,
  end_date date,
  modality text check(modality in ('presencial','virtual','hibrida')),
  location text,
  syllabus text,
  min_participants integer not null default 1 check(min_participants > 0),
  capacity integer not null check(capacity >= min_participants),
  estimated_cost numeric(12,2) check(estimated_cost >= 0),
  published_at timestamptz,
  approved_by uuid references public.staff_profiles(id),
  previous_edition_id uuid references public.course_editions(id),
  created_at timestamptz not null default now(),
  check(end_date is null or start_date is null or end_date >= start_date),
  check(origin <> 'empresarial' or (company_id is not null and visibility='privada'))
);
create index editions_course_idx on public.course_editions(course_id,status);
create table public.edition_sessions (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.course_editions(id),
  room_id uuid references public.rooms(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null check(ends_at > starts_at),
  unique(id,edition_id)
);
create table public.edition_prices (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.course_editions(id),
  price_type text not null check(price_type in ('afiliado','publico','estudiante','empresarial','otro')),
  base_amount numeric(12,2) not null check(base_amount >= 0),
  tax_amount numeric(12,2) not null default 0 check(tax_amount >= 0),
  currency char(3) not null default 'MXN' check(currency='MXN'),
  unique(edition_id,price_type),
  unique(id,edition_id)
);
-- One interest can have a known person or a company/contact; topic may be outside catalog.
create table public.interests (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people(id),
  company_id uuid references public.companies(id),
  course_id uuid references public.courses(id),
  requested_topic text,
  type text not null check(type in ('individual','lugares_empresa','cerrado_empresa')),
  requested_seats integer not null default 1 check(requested_seats > 0),
  preferred_schedule text,
  preferred_level text,
  requested_hours numeric(6,2) check(requested_hours > 0),
  preferred_location text,
  required_documents text,
  status text not null default 'registrado' check(status in ('registrado','espera_oferta','oferta_enviada','inscripcion_pendiente','confirmado','cerrado_sin_concretar')),
  source text not null check(source in ('portal','whatsapp','telefono','presencial','otro')),
  created_at timestamptz not null default now(),
  check(course_id is not null or nullif(btrim(requested_topic),'') is not null),
  check((type='individual' and requested_seats=1) or (type<>'individual' and company_id is not null))
);
create index interests_course_idx on public.interests(course_id,status,created_at);
create table public.interest_events (
  id uuid primary key default gen_random_uuid(),
  interest_id uuid not null references public.interests(id),
  staff_id uuid references public.staff_profiles(id),
  event_type text not null,
  channel text,
  notes text,
  occurred_at timestamptz not null default now()
);
create table public.interest_offers (
  id uuid primary key default gen_random_uuid(),
  interest_id uuid not null references public.interests(id),
  edition_id uuid not null references public.course_editions(id),
  status text not null default 'enviada' check(status in ('enviada','aceptada','rechazada','sin_respuesta')),
  notes text,
  offered_at timestamptz not null default now(),
  unique(interest_id,edition_id)
);
-- Order groups a single payer and several participants for one edition.
create table public.registration_orders (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.course_editions(id),
  contact_id uuid not null references public.people(id),
  company_id uuid references public.companies(id),
  requested_method text check(requested_method in ('transferencia','efectivo','fecap')),
  source text not null check(source in ('portal','whatsapp','telefono','presencial','otro')),
  idempotency_key uuid unique,
  created_at timestamptz not null default now(),
  unique(id,edition_id)
);
create sequence public.enrollment_folio_seq;
create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  folio text not null unique default ('ICIC-' || to_char(now() at time zone 'America/Mexico_City','YYYY') || '-' || lpad(nextval('public.enrollment_folio_seq')::text,8,'0')),
  order_id uuid not null,
  edition_id uuid not null,
  person_id uuid not null references public.people(id),
  interest_id uuid references public.interests(id),
  edition_price_id uuid,
  quoted_total numeric(12,2) not null check(quoted_total >= 0),
  status text not null default 'preinscrita' check(status in ('preinscrita','confirmada','cancelada','lista_espera')),
  attendance_response text not null default 'no_habilitada' check(attendance_response in ('no_habilitada','por_confirmar','confirmada','no_asistira')),
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key(order_id,edition_id) references public.registration_orders(id,edition_id),
  foreign key(edition_price_id,edition_id) references public.edition_prices(id,edition_id),
  unique(id,edition_id),
  check(status='confirmada' or attendance_response='no_habilitada')
);
create unique index enrollments_active_person_edition on public.enrollments(edition_id,person_id) where status <> 'cancelada';
create index enrollments_edition_status on public.enrollments(edition_id,status);
-- Payments belong to an order, not each member, so one company payment is not counted multiple times.
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.registration_orders(id),
  method text not null check(method in ('transferencia','efectivo','fecap')),
  reported_amount numeric(12,2) not null check(reported_amount >= 0),
  validated_amount numeric(12,2) not null default 0 check(validated_amount >= 0 and validated_amount <= reported_amount),
  status text not null default 'pendiente' check(status in ('pendiente','por_validar','validado','rechazado')),
  external_reference text,
  validated_by uuid references public.staff_profiles(id),
  validated_at timestamptz,
  created_at timestamptz not null default now(),
  check(status='validado' or validated_amount=0),
  check(status<>'validado' or (validated_by is not null and validated_at is not null))
);
create index payments_order_idx on public.payments(order_id,status);
create table public.payment_receipts (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id),
  drive_file_id text not null unique,
  drive_folder_id text not null,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check(size_bytes > 0),
  uploaded_at timestamptz not null default now()
);
create table public.payment_reviews (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id),
  reviewer_id uuid not null references public.staff_profiles(id),
  result text not null check(result in ('pendiente','validado','rechazado')),
  amount numeric(12,2) check(amount >= 0),
  notes text,
  reviewed_at timestamptz not null default now(),
  check(result<>'rechazado' or nullif(btrim(notes),'') is not null)
);
create table public.tracking_tokens (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.enrollments(id),
  token_hash text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  check(expires_at > created_at)
);
create table public.attendance_responses (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.enrollments(id),
  response text not null check(response in ('confirmada','no_asistira')),
  source text not null check(source in ('portal','whatsapp','telefono','presencial')),
  staff_id uuid references public.staff_profiles(id),
  responded_at timestamptz not null default now(),
  check(source='portal' or staff_id is not null)
);
create table public.session_attendance (
  enrollment_id uuid not null,
  session_id uuid not null,
  edition_id uuid not null,
  status text not null check(status in ('presente','ausente','justificado')),
  recorded_by uuid not null references public.staff_profiles(id),
  recorded_at timestamptz not null default now(),
  primary key(enrollment_id,session_id),
  foreign key(enrollment_id,edition_id) references public.enrollments(id,edition_id),
  foreign key(session_id,edition_id) references public.edition_sessions(id,edition_id)
);
create table public.communications (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people(id),
  enrollment_id uuid references public.enrollments(id),
  interest_id uuid references public.interests(id),
  channel text not null check(channel in ('email','whatsapp')),
  event_type text not null,
  template_key text not null,
  status text not null check(status in ('pendiente','procesando','enviado','error','preparado','envio_declarado','cancelado')),
  destination text not null,
  dedup_key text not null unique,
  scheduled_at timestamptz not null default now(),
  provider_id text,
  staff_id uuid references public.staff_profiles(id),
  created_at timestamptz not null default now(),
  check((channel='email' and status in ('pendiente','procesando','enviado','error','cancelado')) or (channel='whatsapp' and status in ('preparado','envio_declarado','cancelado'))),
  check(status<>'envio_declarado' or staff_id is not null)
);
create table public.communication_attempts (
  id uuid primary key default gen_random_uuid(),
  communication_id uuid not null references public.communications(id),
  outcome text not null,
  error_code text,
  attempted_at timestamptz not null default now()
);
create index communications_queue_idx on public.communications(channel,status,scheduled_at);
create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid references public.staff_profiles(id),
  entity_type text not null,
  entity_id uuid not null,
  action text not null,
  details jsonb not null default '{}',
  occurred_at timestamptz not null default now()
);
create table public.upload_jobs (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id),
  idempotency_key uuid not null unique,
  status text not null default 'pendiente' check(status in ('pendiente','procesando','completado','error')),
  drive_file_id text,
  error_code text,
  created_at timestamptz not null default now()
);
-- Initial deny-by-default: only trusted server services may access these tables.
-- No direct public/anonymous/authenticated client access until reviewed RLS policies exist.
do $$ declare r record; begin
  for r in select tablename from pg_tables where schemaname='public' and tablename in (
    'staff_profiles','companies','people','company_contacts','contact_consents','courses','instructors','rooms',
    'monthly_plans','course_editions','edition_sessions','edition_prices','interests','interest_events','interest_offers',
    'registration_orders','enrollments','payments','payment_receipts','payment_reviews','tracking_tokens',
    'attendance_responses','session_attendance','communications','communication_attempts','audit_events','upload_jobs') loop
    execute format('alter table public.%I enable row level security',r.tablename);
    execute format('revoke all on table public.%I from anon, authenticated',r.tablename);
    execute format('grant select, insert, update, delete on table public.%I to service_role',r.tablename);
  end loop;
end $$;
revoke all on sequence public.enrollment_folio_seq from anon, authenticated;
grant usage, select on sequence public.enrollment_folio_seq to service_role;
commit;
