-- Existing FBN Care projects. A new installation uses setup.sql, then this file.
create or replace function public.care_browser_hash() returns text
language sql stable security invoker set search_path='' as $$
 select case when v ~ '^[a-f0-9]{64}$' then encode(sha256(convert_to(v,'UTF8')),'hex') end
 from (select nullif(current_setting('request.headers',true),'')::jsonb->>'x-care-browser' as v) h
$$;
revoke all on function public.care_browser_hash() from public,anon;
grant execute on function public.care_browser_hash() to authenticated;

create table public.care_devices(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 browser_hash text not null default public.care_browser_hash(),
 session_id uuid not null default ((auth.jwt()->>'session_id')::uuid),
 approved boolean not null default false,
 created_at timestamptz not null default now(),
 unique(user_id,browser_hash)
);
alter table public.care_devices enable row level security;
revoke all on public.care_devices from public,anon,authenticated;
grant select,insert(session_id),update(session_id) on public.care_devices to authenticated;
create policy own_browser on public.care_devices for select to authenticated using(
 user_id=auth.uid() and (browser_hash=public.care_browser_hash() or session_id=(auth.jwt()->>'session_id')::uuid));
create policy register_browser on public.care_devices for insert to authenticated with check(
 user_id=auth.uid() and browser_hash=public.care_browser_hash() and session_id=(auth.jwt()->>'session_id')::uuid
 and not approved and exists(select 1 from public.care_staff f where f.user_id=auth.uid() and f.active));
create policy bind_browser on public.care_devices for update to authenticated using(
 user_id=auth.uid() and browser_hash=public.care_browser_hash()) with check(
 user_id=auth.uid() and browser_hash=public.care_browser_hash() and session_id=(auth.jwt()->>'session_id')::uuid);

create function public.care_check_browser() returns table(device_code text, verified boolean)
language plpgsql security invoker set search_path='' as $$
declare
 sid uuid:=(auth.jwt()->>'session_id')::uuid;
begin
 if sid is null or public.care_browser_hash() is null then raise exception 'Missing browser or session'; end if;
 return query
 insert into public.care_devices as d(session_id) values(sid)
 on conflict(user_id,browser_hash) do update set session_id=excluded.session_id
 returning upper(left(replace(d.id::text,'-',''),12)),d.approved;
end $$;
revoke all on function public.care_check_browser() from public,anon;
grant execute on function public.care_check_browser() to authenticated;

create or replace function public.care_allowed(cls text, restricted boolean, as_role text default null, as_name text default null)
returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from public.care_devices d where d.user_id=auth.uid() and d.approved
 and d.session_id=(auth.jwt()->>'session_id')::uuid)
 and exists(select 1 from public.care_staff f where f.user_id=auth.uid() and f.active
 and (as_role is null or f.duty=as_role) and (as_name is null or f.staff_name=as_name)
 and (not restricted or f.duty<>'GVBM')
 and (f.duty='Admin' or f.scope=cls or (f.duty='Khối trưởng' and f.scope=substring(cls from '^[0-9]+'))))
$$;
create or replace function care_ops.check_enrolment() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.active and (tg_op='INSERT' or not old.active or old.user_id<>new.user_id) then
  if not exists(select 1 from auth.users u where u.id=new.user_id and u.email_confirmed_at is not null) then
    raise exception 'Cần tài khoản đã xác nhận';
  end if;
  new.ready_at=clock_timestamp();
 end if;
 return new;
end $$;
