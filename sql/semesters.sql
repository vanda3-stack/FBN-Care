-- One-time import correction confirmed by the school. Keep staff edit attribution,
-- including who moved the archived profile to the trash. Run as one transaction.
lock table public.care_students in access exclusive mode;
alter table public.care_students disable trigger student_revision;
update public.care_students set term='HK1', revision=revision+1
 where term is null or btrim(term) in ('','HKI','Học kì 1','Học kỳ 1','Học kỳ I');
alter table public.care_students enable trigger student_revision;
alter table public.care_students alter column term set not null,
  add constraint care_students_semester check (term in ('HK1','HK2'));
notify pgrst,'reload schema';
