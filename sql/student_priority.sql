-- Priority belongs to the student and stays independent of individual notes.
alter table public.care_students add column is_priority boolean not null default false;
grant insert(is_priority),update(is_priority) on public.care_students to authenticated;

-- An editor may attach a missing record to a parent meeting. Once linked, the
-- existing file stays intact. File access continues to use private Storage RLS.
create function care_ops.check_meeting_file() returns trigger language plpgsql
security invoker set search_path='' as $$
begin
  if new.attachment is not distinct from old.attachment and new.filename is not distinct from old.filename then
    return new;
  end if;
  if old.attachment is not null or old.kind <> 'Trao đổi PH' or auth.uid() is null
     or new.attachment is null or nullif(btrim(new.filename),'') is null
     or split_part(new.attachment,'/',1) <> old.student_id::text
     or split_part(new.attachment,'/',2) <> auth.uid()::text
     or split_part(new.attachment,'/',3) !~ '^[a-f0-9-]{36}$'
     or array_length(string_to_array(new.attachment,'/'),1) <> 3 then
    raise exception 'Invalid meeting file' using errcode='42501';
  end if;
  return new;
end $$;
revoke all on function care_ops.check_meeting_file() from public,anon,authenticated;
create trigger care_meeting_file before update of attachment,filename on public.care_log
for each row execute function care_ops.check_meeting_file();
grant update(attachment,filename) on public.care_log to authenticated;
notify pgrst, 'reload schema';
