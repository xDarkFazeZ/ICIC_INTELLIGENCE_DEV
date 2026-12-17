-- Apply only to the DEV project igxhaubdnfdyfmogadkd after migration 20261215000300.
-- User confirmed Excel and FASAR, in addition to PRUEBA records, are test data.
begin;
do $$
begin
  if (select count(*) from public.courses where (id,slug) in (
    ('ad5065cb-47f9-4c34-981a-485d9c816b17'::uuid,'prueba-autocad-basico-20261211'),
    ('ed11e1bd-f2c3-4fb3-bc1a-7d12ba0decfb'::uuid,'prueba-acabados-de-yeso'),
    ('8c05c2f5-0097-45fe-843f-3a2325d60748'::uuid,'prueba-revit-i'),
    ('e305f505-37f8-4d09-8d8d-24fcc47e08b3'::uuid,'excel-experto-enero-2027'),
    ('f33cbcd4-b704-4cce-b966-64531ba86986'::uuid,'fasar-enero-2027'))) <> 5
  then raise exception 'Unexpected prototype inventory; review before retiring data'; end if;
end $$;
update public.courses set active=false,archived_at=coalesce(archived_at,now()) where id in (
  'ad5065cb-47f9-4c34-981a-485d9c816b17','ed11e1bd-f2c3-4fb3-bc1a-7d12ba0decfb',
  '8c05c2f5-0097-45fe-843f-3a2325d60748','e305f505-37f8-4d09-8d8d-24fcc47e08b3',
  'f33cbcd4-b704-4cce-b966-64531ba86986');
update public.course_editions set archived_at=coalesce(archived_at,now()),portal_interest_enabled=false
  where course_id in (select id from public.courses where archived_at is not null);
update public.interests set archived_at=coalesce(archived_at,now()) where course_id in (
  select id from public.courses where archived_at is not null);
-- Retire only profiles explicitly marked as fixtures. Preserve real contacts from former test courses.
update public.people set archived_at=coalesce(archived_at,now())
  where full_name like 'PRUEBA · %' and email like '%@example.invalid';
update public.interests set archived_at=coalesce(archived_at,now()) where person_id in (
  select id from public.people where archived_at is not null);
do $$
begin
  if (select count(*) from public.course_editions where id in (
    '741a7d0c-8d6e-47aa-9a33-f5494fdbcc42','a03c79b3-0f8d-42c1-9fa4-ce754387c479',
    '437c8cf3-8eb2-4c8d-a407-6ccd8a16bc71','1b4d0058-e5a9-4bb5-98c3-c78e7ce8db6f',
    '5155389e-0254-4ac1-abb5-0cf1a27405ef') and period_month='2027-01-01' and archived_at is null)<>5
  then raise exception 'January real program incomplete'; end if;
end $$;
update public.course_editions set portal_interest_enabled=true where id in (
  '741a7d0c-8d6e-47aa-9a33-f5494fdbcc42','a03c79b3-0f8d-42c1-9fa4-ce754387c479',
  '437c8cf3-8eb2-4c8d-a407-6ccd8a16bc71','1b4d0058-e5a9-4bb5-98c3-c78e7ce8db6f',
  '5155389e-0254-4ac1-abb5-0cf1a27405ef');
commit;
