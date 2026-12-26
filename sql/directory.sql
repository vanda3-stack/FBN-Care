-- Every staff session must be bound to an approved browser.
create function public.care_manager() returns boolean language sql stable security invoker set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from public.care_devices d where d.user_id=auth.uid() and d.approved and d.session_id=(auth.jwt()->>'session_id')::uuid) and exists(select 1 from public.care_staff where user_id=auth.uid() and duty='Admin' and active)
$$;
create function public.care_verified() returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from public.care_devices d where d.user_id=auth.uid()
 and d.approved and d.session_id=(auth.jwt()->>'session_id')::uuid)
$$;
create or replace function public.care_allowed(cls text, restricted boolean, as_role text default null, as_name text default null)
returns boolean language sql stable security invoker set search_path='' as $$
 select public.care_verified() and exists(select 1 from public.care_staff f where f.user_id=auth.uid() and f.active
 and (as_role is null or f.duty=as_role) and (as_name is null or f.staff_name=as_name)
 and (not restricted or f.duty<>'GVBM')
 and (f.duty='Admin' or f.scope=cls or (f.duty='Khối trưởng' and f.scope=substring(cls from '^[0-9]+'))))
$$;
-- Keep sensitive observations out of the shared directory.
create table public.care_directory (
 id uuid primary key references public.care_students(id) on delete cascade,
 name text not null,room text not null
);
alter table public.care_directory enable row level security;
revoke all on public.care_directory from public, anon, authenticated;
grant select on public.care_directory to authenticated;
create policy school_directory on public.care_directory for select to authenticated using(
 (select public.care_verified()) and exists(select 1 from public.care_staff where user_id=auth.uid() and active));
insert into public.care_directory select id,name,room from public.care_students;
create function care_ops.refresh_directory() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_schema<>'public' or tg_table_name<>'care_students' then raise exception 'Invalid trigger';end if;
 insert into public.care_directory values(new.id,new.name,new.room)
 on conflict(id) do update set name=excluded.name,room=excluded.room;
 return new;
end $$;
revoke all on function care_ops.refresh_directory() from public,anon,authenticated;
create trigger care_refresh_directory after insert or update of name,room on public.care_students for each row execute function care_ops.refresh_directory();
revoke all on function public.care_manager(),public.care_verified() from public,anon;
grant execute on function public.care_manager(),public.care_verified() to authenticated;
