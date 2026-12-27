-- The category describes a note, never the author's account or permissions.
-- Imported rows stay unchanged and may have no event date.
alter table public.care_log
  add column category text check (category in ('GVCN','GVBM','CTHS','PH')),
  add column channel text,
  add column participants text,
  add column school_plan text,
  add column parent_feedback text,
  add column follow_owner text,
  add constraint care_category_parent check (category is null or ((category='PH') = (kind='Trao đổi PH'))),
  add constraint care_subject_required check (category is distinct from 'GVBM' or nullif(btrim(subject),'') is not null),
  add constraint care_parent_fields check (kind='Trao đổi PH' or
     (channel is null and participants is null and school_plan is null and parent_feedback is null)),
  add constraint care_note_date check (category is null or source_key is not null or day is not null);

-- Column grants retain existing row policies and keep writer, source, kind, and files immutable.
grant insert(category,channel,participants,school_plan,parent_feedback,follow_owner),
      update(category,channel,participants,school_plan,parent_feedback,follow_owner,day)
on public.care_log to authenticated;

create function care_ops.check_note_date() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if new.day > (now() at time zone 'Asia/Ho_Chi_Minh')::date
    or (old.day is not null and new.day is null) then
    raise exception 'Ngày ghi nhận không hợp lệ';
  end if;
  return new;
end $$;
revoke all on function care_ops.check_note_date() from public,anon,authenticated;
create trigger care_note_date_check before update of day on public.care_log
  for each row execute function care_ops.check_note_date();
notify pgrst,'reload schema';
