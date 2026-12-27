-- Only publish school-level totals. Student and journal access stays authenticated.
alter table public.care_overview add column lower_rooms integer, add column upper_rooms integer,
  add column lower_notes integer, add column upper_notes integer, add column notes integer;

create or replace function care_ops.recount_overview() returns void
language sql security invoker set search_path='' as $$
  with totals as (
    select count(*) n, count(distinct room) rooms,
      count(*) filter(where room ~ '^[6-9]') lo, count(*) filter(where room ~ '^1[012]') hi,
      count(distinct room) filter(where room ~ '^[6-9]') lr, count(distinct room) filter(where room ~ '^1[012]') hr,
      coalesce(sum(entries) filter(where room ~ '^[6-9]'),0) ln, coalesce(sum(entries) filter(where room ~ '^1[012]'),0) hn
    from public.care_students s
    left join (select student_id,count(*) as entries from public.care_log where not archived group by student_id) l
      on l.student_id=s.id
    where not s.archived
  )
  insert into public.care_overview (students, classes, lower_students, upper_students,lower_rooms,upper_rooms,lower_notes,upper_notes,notes)
  select case when n>=5 or n=0 then n end, case when n>=5 or n=0 then rooms end,
    case when least(lo,hi)>=5 then lo end, case when least(lo,hi)>=5 then hi end,
    case when least(lo,hi)>=5 then lr end, case when least(lo,hi)>=5 then hr end,
    case when least(lo,hi)>=5 then ln end, case when least(lo,hi)>=5 then hn end,
    case when n>=5 or n=0 then ln+hn end
  from totals
  on conflict(singleton) do update set
    students=excluded.students, classes=excluded.classes, lower_students=excluded.lower_students, upper_students=excluded.upper_students,
    lower_rooms=excluded.lower_rooms,upper_rooms=excluded.upper_rooms,lower_notes=excluded.lower_notes,upper_notes=excluded.upper_notes,notes=excluded.notes
$$;
revoke all on function care_ops.recount_overview() from public,anon,authenticated;
create or replace function care_ops.refresh_overview() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_table_schema <> 'public' or tg_table_name not in ('care_students','care_log') then
    raise exception 'Invalid trigger';
  end if;
  perform pg_advisory_xact_lock(372865971);
  perform care_ops.recount_overview();
  return null;
end $$;
revoke all on function care_ops.refresh_overview() from public,anon,authenticated;
create trigger care_refresh_note_totals after insert or update of student_id,archived or delete or truncate on public.care_log
  for each statement execute function care_ops.refresh_overview();
select care_ops.recount_overview();
notify pgrst, 'reload schema';
