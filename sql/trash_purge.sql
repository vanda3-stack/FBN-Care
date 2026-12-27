-- A queue of exact object paths lets the client retry Storage API clean-up
-- after a database purge. No file can be queued directly by an API client.
create table care_ops.purge_files (
  path text primary key,
  requested_by uuid not null
);
alter table care_ops.purge_files enable row level security;
revoke all on care_ops.purge_files from public,anon,authenticated;

create function care_ops.purge_record(p_kind text,p_id uuid,p_revision bigint)
returns integer language plpgsql security definer set search_path='' as $$
declare
  student uuid;
  class_name text;
  actor uuid := auth.uid();
  removed_by uuid;
  paths text[];
  queued integer;
begin
  if actor is null or not public.care_verified() then
    raise exception 'Access denied' using errcode='42501';
  end if;
  if p_kind='student' then
    select id, room, changed_by into student,class_name,removed_by
      from public.care_students where id=p_id and archived and revision=p_revision for update;
  elsif p_kind='log' then
    select s.id,s.room,l.changed_by into student,class_name,removed_by
      from public.care_log l join public.care_students s on l.student_id=s.id
      where l.id=p_id and l.archived and l.revision=p_revision and not s.archived
      for update of s,l;
  end if;
  if student is null or not public.care_can_edit(class_name)
    or (removed_by is distinct from actor and not public.care_manager()) then
    raise exception 'Item unavailable or changed' using errcode='42501';
  end if;

  with gone as (
    delete from public.care_log where student_id=student and (p_kind='student' or id=p_id)
    returning attachment
  ) select array_agg(attachment) into paths from gone where attachment is not null;
  if p_kind='student' then
    delete from public.care_students where id=student and archived and revision=p_revision;
    if not found then raise exception 'Student changed'; end if;
  end if;

  insert into care_ops.purge_files(path,requested_by)
    select distinct f.path,actor from unnest(paths) as f(path)
    where split_part(f.path,'/',1)=student::text
      and exists(select 1 from storage.objects o where o.bucket_id='care-private' and o.name=f.path)
      and not exists(select 1 from public.care_log l where l.attachment=f.path)
    on conflict do nothing;
  get diagnostics queued = row_count;
  return queued;
end $$;

create function public.care_purge(p_kind text,p_id uuid,p_revision bigint) returns integer
language sql security invoker set search_path='' as $$
  select care_ops.purge_record(p_kind,p_id,p_revision)
$$;

create function care_ops.may_clean_file(file_path text) returns boolean
language sql stable security definer set search_path='' as $$
  select public.care_verified() and exists(
    select 1 from care_ops.purge_files q where q.path=file_path
    and (q.requested_by=auth.uid() or public.care_manager())
    and exists(select 1 from public.care_staff s where s.user_id=auth.uid() and s.active)
    and not exists(select 1 from public.care_log l where l.attachment=file_path))
$$;
create policy care_purge_file_read on storage.objects for select to authenticated
  using(bucket_id='care-private' and care_ops.may_clean_file(name));
create policy care_purge_file_delete on storage.objects for delete to authenticated
  using(bucket_id='care-private' and care_ops.may_clean_file(name));

create function care_ops.pending_files() returns text[]
language plpgsql security definer set search_path='' as $$
begin
  if not public.care_verified() or not exists(
    select 1 from public.care_staff where user_id=auth.uid() and active
  ) then raise exception 'Access denied' using errcode='42501'; end if;
  delete from care_ops.purge_files q
    where (q.requested_by=auth.uid() or public.care_manager())
    and not exists(select 1 from storage.objects o where o.bucket_id='care-private' and o.name=q.path);
  return array(select path from care_ops.purge_files where care_ops.may_clean_file(path));
end $$;
create function public.care_pending_files() returns text[]
language sql security invoker set search_path='' as $$select care_ops.pending_files()$$;

revoke all on function care_ops.purge_record(text,uuid,bigint), public.care_purge(text,uuid,bigint),
  care_ops.may_clean_file(text),care_ops.pending_files(),public.care_pending_files() from public,anon;
grant execute on function care_ops.purge_record(text,uuid,bigint), public.care_purge(text,uuid,bigint),
  care_ops.may_clean_file(text),care_ops.pending_files(),public.care_pending_files() to authenticated;
notify pgrst,'reload schema';
