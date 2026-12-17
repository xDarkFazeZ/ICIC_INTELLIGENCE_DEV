-- Conteos de personas únicas y filtros de solicitudes individuales para administración.
begin;

create function public.icic_course_interest_counts(p_course_ids uuid[] default null)
returns table(course_id uuid,title text,people_count bigint)
language sql stable security definer set search_path = '' as $$
  select c.id,c.title,count(distinct i.person_id)
  from public.courses c
  left join public.interests i on i.course_id=c.id and i.type='individual'
    and i.status in ('registrado','espera_oferta','oferta_enviada','inscripcion_pendiente')
  where p_course_ids is null or c.id=any(p_course_ids)
  group by c.id,c.title
  having p_course_ids is not null or count(distinct i.person_id)>0
  order by count(distinct i.person_id) desc,c.title,c.id
  limit case when p_course_ids is null then 50 else 100 end;
$$;

create function public.icic_individual_interests(
  p_course_id uuid default null,p_topic text default null,p_person_id uuid default null,
  p_outside boolean default false,p_open_only boolean default false
)
returns setof public.interests
language sql stable security definer set search_path = '' as $$
  select i.* from public.interests i
  where i.type='individual'
    and (p_course_id is null or i.course_id=p_course_id)
    and (p_person_id is null or i.person_id=p_person_id)
    and (p_topic is null or (i.course_id is null
      and public.icic_normalize_topic(i.requested_topic)=public.icic_normalize_topic(p_topic)))
    and (not p_outside or i.course_id is null)
    and (not p_open_only or i.status in ('registrado','espera_oferta','oferta_enviada','inscripcion_pendiente'));
$$;

revoke all on function public.icic_course_interest_counts(uuid[]) from public,anon,authenticated;
revoke all on function public.icic_individual_interests(uuid,text,uuid,boolean,boolean) from public,anon,authenticated;
grant execute on function public.icic_course_interest_counts(uuid[]) to service_role;
grant execute on function public.icic_individual_interests(uuid,text,uuid,boolean,boolean) to service_role;
notify pgrst, 'reload schema';
commit;
