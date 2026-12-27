-- All active teachers may manage school records after account and device verification.
-- Admin membership and grants for the account management RPC remain separate.
alter table public.care_staff alter column school_editor set default true;
update public.care_staff set school_editor=true
 where duty in ('GVCN','GVBM','Khối trưởng','CTHĐ') and not school_editor;

create or replace function public.care_allowed(cls text, restricted boolean, as_role text default null, as_name text default null)
returns boolean language sql stable security invoker set search_path='' as $$
 select public.care_verified() and exists(
   select 1 from public.care_staff f
   where f.user_id=auth.uid() and f.active
     and (as_role is null or f.duty=as_role)
     and (as_name is null or f.staff_name=as_name)
     and (f.duty='Admin' or f.school_editor or (
       (not restricted or f.duty<>'GVBM')
       and (f.scope=cls or (f.duty='Khối trưởng' and f.scope=substring(cls from '^[0-9]+')))
     ))
 )
$$;
revoke all on function public.care_allowed(text,boolean,text,text) from public,anon;
grant execute on function public.care_allowed(text,boolean,text,text) to authenticated;

alter policy append_log on public.care_log with check (
  author=auth.uid() and day is not null and day<=(now() at time zone 'Asia/Ho_Chi_Minh')::date
  and kind<>'Hồ sơ gốc'
  and (attachment is null or (kind='Trao đổi PH' and split_part(attachment,'/',1)=student_id::text and split_part(attachment,'/',2)=auth.uid()::text))
  and exists(select 1 from public.care_students s where s.id=student_id and not s.archived
    and public.care_allowed(s.room,true,care_log.duty,care_log.writer))
);
alter policy care_log_change on public.care_log with check (
  exists(select 1 from public.care_students s where s.id=care_log.student_id and not s.archived and public.care_can_edit(s.room))
);
notify pgrst, 'reload schema';
