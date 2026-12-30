-- Imagen mensual del calendario de capacitación: calendarios/AAAA-MM/<uuid>.webp
-- Lectura pública. Sin políticas nuevas en storage.objects: solo escribe el servidor.
begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
  values('calendarios','calendarios',true,2097152,array['image/webp']);
commit;
