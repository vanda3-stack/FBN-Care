-- FBN Care. Run once in a new Supabase project. No default user receives access.
begin;
create table public.care_staff (
 id uuid primary key default gen_random_uuid(),
 active boolean not null default false, ready_at timestamptz,
 user_id uuid not null references auth.users(id) on delete cascade,
 staff_name text not null check(length(trim(staff_name))>0),
 duty text not null check(duty in ('Admin','GVCN','GVBM','CTHĐ','Khối trưởng')),
 scope text not null,
 check(case duty when 'Admin' then scope='*' when 'Khối trưởng' then scope ~ '^([6-9]|1[012])$'
 else scope ~ '^([6-9]|1[012])[A-Z]+[0-9]+$' end),
 unique(user_id,duty,scope)
);
create table public.care_students (
 id uuid primary key default gen_random_uuid(),
 source_key text unique,
 name text not null check(length(trim(name))>0),
 room text not null check(room ~ '^([6-9]|1[012])[A-Z]+[0-9]+$'),
 term text, study text, conduct text, created_at timestamptz not null default now()
);
create table public.care_log (
 id uuid primary key default gen_random_uuid(),
 student_id uuid not null references public.care_students,
 source_key text unique,
 author uuid default auth.uid(), writer text not null, duty text not null,
 kind text not null check(kind in ('Học tập','Rèn luyện','Trao đổi PH','Biện pháp','Đánh giá','Hồ sơ gốc','Thông tin khác','Hẹn rà soát')),
 day date, created_at timestamptz not null default now(),
 body text not null check(length(trim(body))>0), subject text, outcome text,
 progress text check(progress in ('Tiến bộ','Ổn định','Cần hỗ trợ thêm')),
 priority text check(priority in ('Cao','Vừa','Thấp')),
 follow_up date, attachment text, filename text,
 check(follow_up is null or follow_up>=day),
 check((kind='Đánh giá')=(progress is not null)),
 check(kind<>'Hẹn rà soát' or follow_up is not null)
);
create index care_history on public.care_log(student_id, day desc);
alter table public.care_staff enable row level security;
alter table public.care_students enable row level security;
alter table public.care_log enable row level security;
revoke all on public.care_staff,public.care_students,public.care_log from public,anon,authenticated;
grant select on public.care_staff,public.care_students,public.care_log to authenticated;
grant insert(name,room,term,study,conduct) on public.care_students to authenticated;
grant insert(student_id,writer,duty,kind,day,body,subject,outcome,progress,priority,follow_up,attachment,filename) on public.care_log to authenticated;
create policy own_assignments on public.care_staff for select to authenticated using(user_id=auth.uid());
create schema if not exists care_ops;
revoke all on schema care_ops from public,anon,authenticated;
create function care_ops.check_enrolment() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.active and (tg_op='INSERT' or not old.active or old.user_id<>new.user_id) then
  if not exists(select 1 from auth.users u where u.id=new.user_id and u.email_confirmed_at is not null and u.encrypted_password is not null and (current_setting('care.initial_password',true) is null or u.encrypted_password<>extensions.crypt(current_setting('care.initial_password',true),u.encrypted_password))) then
    raise exception 'Cần đặt mật khẩu riêng trước khi cấp quyền hồ sơ';
  end if;
  new.ready_at=clock_timestamp();
 end if;
 return new;
end $$;
create trigger care_activation_check before insert or update on public.care_staff for each row execute function care_ops.check_enrolment();
create or replace function public.care_allowed(cls text, restricted boolean, as_role text default null, as_name text default null)
returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select from public.care_staff f where f.user_id=auth.uid() and f.active
 and exists(select 1 from jsonb_array_elements(auth.jwt()->'amr') m where m->>'method'='password' and f.ready_at < to_timestamp((m->>'timestamp')::bigint))
 and (as_role is null or f.duty=as_role) and (as_name is null or f.staff_name=as_name)
 and (not restricted or f.duty<>'GVBM')
 and (f.duty='Admin' or f.scope=cls or (f.duty='Khối trưởng' and f.scope=substring(cls from '^[0-9]+'))))
$$;
revoke all on function public.care_allowed from public,anon;
grant execute on function public.care_allowed to authenticated;
create policy assigned_students on public.care_students for select to authenticated using(public.care_allowed(room,false));
create policy add_student on public.care_students for insert to authenticated with check(public.care_allowed(room,true));
create policy read_log on public.care_log for select to authenticated using(
 exists(select from public.care_students s where s.id=student_id and public.care_allowed(s.room,kind not in ('Học tập','Rèn luyện','Đánh giá'))));
create policy append_log on public.care_log for insert to authenticated with check(
 author=auth.uid() and day is not null and day<=(now() at time zone 'Asia/Ho_Chi_Minh')::date and kind<>'Hồ sơ gốc'
 and (attachment is null or (kind='Trao đổi PH' and split_part(attachment,'/',1)=student_id::text and split_part(attachment,'/',2)=auth.uid()::text))
 and (duty<>'GVBM' or (kind in ('Học tập','Rèn luyện') and length(trim(coalesce(subject,'')))>0 and priority is null and follow_up is null))
 and exists(select from public.care_students s where s.id=student_id and public.care_allowed(s.room,false,care_log.duty,care_log.writer)));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('care-private','care-private',false,5242880,array['application/pdf','image/jpeg','image/png']);
create policy care_upload on storage.objects for insert to authenticated with check(
 bucket_id='care-private' and split_part(name,'/',2)=auth.uid()::text and
 exists(select from public.care_students s where s.id::text=split_part(storage.objects.name,'/',1) and public.care_allowed(s.room,true)));
create policy care_download on storage.objects for select to authenticated using(
 bucket_id='care-private' and exists(select from public.care_log l where l.attachment=storage.objects.name and l.kind='Trao đổi PH'));
commit;
