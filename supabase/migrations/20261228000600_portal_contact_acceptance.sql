-- Fecha en que el cliente aceptó que ICIC lo contacte sobre su inscripción o solicitud.
-- El servidor rechaza los formularios del portal sin la casilla marcada, así que toda fila nueva la aceptó.
-- Las filas anteriores quedan sin fecha: esa aceptación no se guardó.
begin;
alter table public.portal_interest_requests add column contact_accepted_at timestamptz;
alter table public.portal_interest_requests alter column contact_accepted_at set default now();
comment on column public.portal_interest_requests.contact_accepted_at is
  'Aceptación de contacto para seguimiento de esta solicitud. No autoriza promociones.';
commit;
