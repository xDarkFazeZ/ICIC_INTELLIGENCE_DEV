-- Only the synthetic contact submitted during the browser verification on 2026-12-15.
-- Reversible, with history retained; no course, edition, tariff or session is modified.
begin;
do $$
begin
  if exists(select 1 from public.people where id='5abe3445-f7c4-45e1-a5a0-878c86f4ff64'
    and (full_name<>'PRUEBA · Portal Enero 2027' or email<>'portal.20261215.e2e@example.invalid'))
    then raise exception 'Verification contact identity mismatch'; end if;
end $$;
insert into public.interest_events(interest_id,event_type,channel,notes)
  select id,'archivo_prueba','otro','Prueba del navegador completada; registro retirado de los listados operativos.'
  from public.interests where id='094fe9c2-c272-4973-a18b-00847919b5c1'
    and person_id='5abe3445-f7c4-45e1-a5a0-878c86f4ff64' and archived_at is null;
update public.portal_interest_requests set state='archived'
  where payload->>'email'='portal.20261215.e2e@example.invalid' and interest_id='094fe9c2-c272-4973-a18b-00847919b5c1';
update public.interests set archived_at=coalesce(archived_at,now())
  where id='094fe9c2-c272-4973-a18b-00847919b5c1' and person_id='5abe3445-f7c4-45e1-a5a0-878c86f4ff64';
update public.people set archived_at=coalesce(archived_at,now()) where id='5abe3445-f7c4-45e1-a5a0-878c86f4ff64';
commit;
