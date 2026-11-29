-- Separate private administrative student records from the broader
-- current-session academic record helper. Assigned teachers may view the
-- academic/student records needed for teaching, but not transfer, withdrawal,
-- readmission, status-history, enrollment-history, certificate or fine records.

create or replace function public.can_access_student_private_record(
  p_school_id uuid,
  p_student_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select (select auth.uid()) is not null
    and exists (
      select 1
      from public.students as scoped_student
      where scoped_student.id = p_student_id
        and scoped_student.school_id = p_school_id
    )
    and (
      public.has_school_role(p_school_id, array['admin']::public.school_role[])
      or exists (
        select 1
        from public.students as student
        left join public.people as person
          on person.id = student.person_id
         and person.school_id = student.school_id
        where student.id = p_student_id
          and student.school_id = p_school_id
          and (
            student.user_id = (select auth.uid())
            or person.user_id = (select auth.uid())
          )
      )
      or (
        public.has_school_role(p_school_id, array['parent']::public.school_role[])
        and public.parent_can_access_student(p_student_id)
      )
    );
$function$;

revoke all on function public.can_access_student_private_record(uuid, uuid) from public, anon;
grant execute on function public.can_access_student_private_record(uuid, uuid) to authenticated;

drop policy if exists "school members can read library fines" on public.library_fines;
create policy "school members can read library fines"
on public.library_fines
as permissive
for select
to authenticated
using (public.can_access_student_private_record(school_id, student_id));

drop policy if exists "school members can read student class transitions" on public.student_class_transitions;
create policy "school members can read student class transitions"
on public.student_class_transitions
as permissive
for select
to authenticated
using (public.can_access_student_private_record(school_id, student_id));

drop policy if exists "school members can read student enrollment history" on public.student_enrollment_history;
create policy "school members can read student enrollment history"
on public.student_enrollment_history
as permissive
for select
to authenticated
using (public.can_access_student_private_record(school_id, student_id));

drop policy if exists "school members can read student previous schools" on public.student_previous_schools;
create policy "school members can read student previous schools"
on public.student_previous_schools
as permissive
for select
to authenticated
using (public.can_access_student_private_record(school_id, student_id));

drop policy if exists "school members can read student readmissions" on public.student_readmissions;
create policy "school members can read student readmissions"
on public.student_readmissions
as permissive
for select
to authenticated
using (public.can_access_student_private_record(school_id, student_id));

drop policy if exists "school members can read student status history" on public.student_status_history;
create policy "school members can read student status history"
on public.student_status_history
as permissive
for select
to authenticated
using (public.can_access_student_private_record(school_id, student_id));

drop policy if exists "school members can read student transfer records" on public.student_transfer_records;
create policy "school members can read student transfer records"
on public.student_transfer_records
as permissive
for select
to authenticated
using (public.can_access_student_private_record(school_id, student_id));

drop policy if exists "school members can read student withdrawals" on public.student_withdrawals;
create policy "school members can read student withdrawals"
on public.student_withdrawals
as permissive
for select
to authenticated
using (public.can_access_student_private_record(school_id, student_id));

drop policy if exists "school members can read student certificates" on public.student_certificates;
create policy "school members can read student certificates"
on public.student_certificates
as permissive
for select
to authenticated
using (public.can_access_student_private_record(school_id, student_id));

drop policy if exists "authorised users can read scoped form submissions" on public.school_form_submissions;
create policy "authorised users can read scoped form submissions"
on public.school_form_submissions
as permissive
for select
to authenticated
using (
  public.has_school_role(school_id, array['admin']::public.school_role[])
  or submitted_by = (select auth.uid())
  or (
    student_id is not null
    and public.can_access_student_private_record(school_id, student_id)
  )
);

-- Assert that every sensitive table now uses the private-record helper.
do $$
declare
  v_policy record;
begin
  for v_policy in
    select tablename, policyname, qual
    from pg_policies
    where schemaname = 'public'
      and (tablename, policyname) in (
        ('library_fines', 'school members can read library fines'),
        ('student_class_transitions', 'school members can read student class transitions'),
        ('student_enrollment_history', 'school members can read student enrollment history'),
        ('student_previous_schools', 'school members can read student previous schools'),
        ('student_readmissions', 'school members can read student readmissions'),
        ('student_status_history', 'school members can read student status history'),
        ('student_transfer_records', 'school members can read student transfer records'),
        ('student_withdrawals', 'school members can read student withdrawals'),
        ('student_certificates', 'school members can read student certificates'),
        ('school_form_submissions', 'authorised users can read scoped form submissions')
      )
  loop
    if v_policy.qual is null or position('can_access_student_private_record' in v_policy.qual) = 0 then
      raise exception 'Sensitive student policy %.% is not using the private-record helper', v_policy.tablename, v_policy.policyname;
    end if;
  end loop;
end;
$$;
