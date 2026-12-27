-- Opt in only the named project's current active staff, identified by immutable
-- Auth IDs. No grant to guests, self-registrations, locked or future accounts.
create table care_ops.direct_staff (
 user_id uuid primary key references auth.users(id) on delete cascade,
 administrator boolean not null,
 starts_at timestamptz not null default now()
);
alter table care_ops.direct_staff enable row level security;
revoke all on care_ops.direct_staff from public,anon,authenticated;
insert into care_ops.direct_staff(user_id,administrator)
select s.user_id, bool_or(s.duty='Admin')
 from public.care_staff s join auth.users u on u.id=s.user_id
 where s.active and u.deleted_at is null and u.email_confirmed_at is not null
 and not u.is_anonymous and (u.banned_until is null or u.banned_until<now())
 and ((s.duty<>'Admin' and lower(u.email) like '%@fe.edu.vn') or
      (s.duty='Admin' and lower(u.email)='admin@fbn-care.invalid'))
 group by s.user_id;

-- Internal lookup checks the caller's own live password session, not client-supplied identity.
create function care_ops.direct_session() returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and (auth.jwt()->>'role')='authenticated'
 and exists(select 1 from jsonb_array_elements(auth.jwt()->'amr') m where m->>'method'='password')
 and exists (
  select 1 from care_ops.direct_staff d
  join auth.users u on u.id=d.user_id
  join auth.sessions t on t.user_id=d.user_id
  join public.care_staff s on s.user_id=d.user_id and s.active
  where d.user_id=auth.uid() and t.id=(auth.jwt()->>'session_id')::uuid
    and t.created_at>=d.starts_at and (t.not_after is null or t.not_after>now())
    and u.email_confirmed_at is not null and u.deleted_at is null and not u.is_anonymous
    and (u.banned_until is null or u.banned_until<now())
    and ((d.administrator and s.duty='Admin' and lower(u.email)='admin@fbn-care.invalid')
     or (not d.administrator and s.duty<>'Admin' and lower(u.email) like '%@fe.edu.vn'))
 )
$$;
revoke all on function care_ops.direct_session() from public,anon;
grant execute on function care_ops.direct_session() to authenticated;

create or replace function public.care_verified() returns boolean
language sql stable security invoker set search_path='' as $$
 select (select care_ops.direct_session()) or exists(
   select 1 from public.care_devices d where d.user_id=auth.uid()
   and d.approved and d.session_id=(auth.jwt()->>'session_id')::uuid)
$$;
create or replace function public.care_manager() returns boolean
language sql stable security invoker set search_path='' as $$
 select auth.uid() is not null and public.care_verified() and exists(
  select 1 from public.care_staff where user_id=auth.uid() and duty='Admin' and active)
$$;
create or replace function public.care_check_browser() returns table(device_code text,verified boolean)
language plpgsql security invoker set search_path='' as $$
declare sid uuid:=(auth.jwt()->>'session_id')::uuid;
begin
 if care_ops.direct_session() then
  return query select null::text,true;
  return;
 end if;
 if sid is null or public.care_browser_hash() is null then raise exception 'Missing browser or session';end if;
 return query insert into public.care_devices as d(session_id) values(sid)
 on conflict(user_id,browser_hash) do update set session_id=excluded.session_id
 returning upper(left(replace(d.id::text,'-',''),12)),d.approved;
end $$;
revoke all on function public.care_check_browser(),public.care_verified(),public.care_manager() from public,anon;
grant execute on function public.care_check_browser(),public.care_verified(),public.care_manager() to authenticated;
notify pgrst,'reload schema';
