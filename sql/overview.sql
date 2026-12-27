-- The public homepage can read one aggregate row only.
-- No anonymous access to student, directory, device, staff, or log rows.
create table public.care_overview (
  singleton boolean primary key default true check (singleton),
  students integer, classes integer,
  lower_students integer, upper_students integer
);
alter table public.care_overview enable row level security;
revoke all on public.care_overview from public, anon, authenticated;
grant select on public.care_overview to anon, authenticated;
create policy overview_totals on public.care_overview
  for select to anon, authenticated using (singleton);

create function care_ops.recount_overview() returns void
language sql security invoker set search_path='' as $$
  insert into public.care_overview (students, classes, lower_students, upper_students)
  select case when n >= 5 or n = 0 then n end,
         case when n >= 5 or n = 0 then rooms end,
         case when least(lo,hi) >= 5 then lo end,
         case when least(lo,hi) >= 5 then hi end
  from (
    select count(*) n, count(distinct room) rooms,
           count(*) filter(where room ~ '^[6-9]') lo,
           count(*) filter(where room ~ '^1[012]') hi
    from public.care_students
  ) x
  on conflict(singleton) do update set
    students=excluded.students, classes=excluded.classes,
    lower_students=excluded.lower_students, upper_students=excluded.upper_students
$$;
revoke all on function care_ops.recount_overview() from public, anon, authenticated;

create function care_ops.refresh_overview() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_table_schema <> 'public' or tg_table_name <> 'care_students' then
    raise exception 'Invalid trigger';
  end if;
  perform pg_advisory_xact_lock(372865971);
  perform care_ops.recount_overview();
  return null;
end $$;
revoke all on function care_ops.refresh_overview() from public, anon, authenticated;
create trigger care_refresh_overview
  after insert or update of room or delete or truncate on public.care_students
  for each statement execute function care_ops.refresh_overview();
select care_ops.recount_overview();
