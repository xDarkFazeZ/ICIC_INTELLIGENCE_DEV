-- Los grupos nuevos se muestran en el portal sin un paso aparte; el catálogo decide en qué mes.
-- No cambia los grupos existentes. Los privados siguen fuera por su visibilidad.
alter table public.course_editions alter column portal_interest_enabled set default true;
