-- All active, verified school staff can read the common student records.
-- Existing author and class checks on writes and private attachments stay intact.
create policy school_student_read on public.care_students for select to authenticated using (
 (select public.care_verified()) and exists (
  select 1 from public.care_staff f where f.user_id=(select auth.uid()) and f.active
 )
);
create policy school_source_read on public.care_log for select to authenticated using (
 (select public.care_verified()) and exists (
  select 1 from public.care_staff f where f.user_id=(select auth.uid()) and f.active
 ) and (source_key is not null or kind in ('Học tập','Rèn luyện','Đánh giá'))
 and attachment is null
);
