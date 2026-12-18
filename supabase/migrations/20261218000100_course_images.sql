begin;
alter table public.courses
  add column if not exists image_path text,
  add column if not exists image_alt text;

alter table public.courses drop constraint if exists courses_image_reference_check;
alter table public.courses add constraint courses_image_reference_check check (
  (image_path is null and image_alt is null) or (
    image_path is not null and image_alt is not null
    and image_path ~ ('^' || id::text || '/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}[.]webp$')
    and length(btrim(image_alt)) between 1 and 180
    and image_alt !~ '[[:cntrl:]]'
  )
);
commit;
