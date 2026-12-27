-- Authenticated school staff only. Archiving is reversible and never cascades.
alter table public.care_students add column archived boolean not null default false,
 add column revision bigint not null default 0, add column changed_at timestamptz, add column changed_by uuid;
alter table public.care_log add column archived boolean not null default false,
 add column revision bigint not null default 0, add column changed_at timestamptz, add column changed_by uuid;
alter table public.care_staff add column school_editor boolean not null default false;

create function public.care_can_edit(cls text) returns boolean
language sql stable security invoker set search_path='' as $$
 select public.care_allowed(cls,true) or (
   public.care_verified() and exists (
   select 1 from public.care_staff f where f.user_id=auth.uid() and f.active and f.school_editor
   ))
$$;
revoke all on function public.care_can_edit(text) from public,anon;
grant execute on function public.care_can_edit(text) to authenticated;

create function care_ops.record_revision() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 new.revision := old.revision+1;
 new.changed_at := clock_timestamp();
 new.changed_by := auth.uid();
 return new;
end $$;
revoke all on function care_ops.record_revision() from public,anon,authenticated;
create trigger student_revision before update on public.care_students for each row execute function care_ops.record_revision();
create trigger log_revision before update on public.care_log for each row execute function care_ops.record_revision();

grant update(name,room,term,study,conduct,archived) on public.care_students to authenticated;
grant update(subject,body,outcome,progress,priority,follow_up,archived) on public.care_log to authenticated;
create policy care_student_change on public.care_students for update to authenticated
 using (public.care_can_edit(room)) with check (public.care_can_edit(room));
create policy care_student_add_editor on public.care_students for insert to authenticated
 with check (public.care_can_edit(room));
create policy care_student_trash on public.care_students as restrictive for select to authenticated
 using (not archived or public.care_can_edit(room));
create policy care_directory_active on public.care_directory as restrictive for select to authenticated
 using (exists (select 1 from public.care_students s where s.id=care_directory.id and not s.archived));

create policy care_log_change on public.care_log for update to authenticated
 using (exists(select 1 from public.care_students s where s.id=care_log.student_id and not s.archived and public.care_can_edit(s.room)))
 with check (exists(select 1 from public.care_students s where s.id=care_log.student_id and not s.archived and public.care_can_edit(s.room))
 and (duty<>'GVBM' or (length(trim(coalesce(subject,'')))>0 and priority is null and follow_up is null)));
create policy care_log_trash on public.care_log as restrictive for select to authenticated
 using (exists(select 1 from public.care_students s where s.id=care_log.student_id and not s.archived
 and (not care_log.archived or public.care_can_edit(s.room))));
create policy care_log_active_student on public.care_log as restrictive for insert to authenticated
 with check (exists(select 1 from public.care_students s where s.id=care_log.student_id and not s.archived));

create or replace function care_ops.recount_overview() returns void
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
    from public.care_students where not archived
  ) x
  on conflict(singleton) do update set
    students=excluded.students, classes=excluded.classes,
    lower_students=excluded.lower_students, upper_students=excluded.upper_students
$$;
revoke all on function care_ops.recount_overview() from public, anon, authenticated;

create trigger care_archive_overview after update of archived on public.care_students
 for each statement execute function care_ops.refresh_overview();
notify pgrst, 'reload schema';
