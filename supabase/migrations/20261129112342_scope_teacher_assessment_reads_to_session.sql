-- Keep teacher read access aligned to the academic session of the record.
-- Earlier policies matched only school/class/subject. A teacher assigned the same
-- class and subject in a later session could then read older-session records.
-- Parent/student ownership and teacher-owned assignment access are preserved.

drop policy if exists "authorized users can read assessment scores" on public.assessment_scores;
create policy "authorized users can read assessment scores"
on public.assessment_scores
as permissive
for select
to authenticated
using (
  public.parent_can_access_student(student_id)
  or exists (
    select 1
    from public.students st
    where st.id = assessment_scores.student_id
      and st.school_id = assessment_scores.school_id
      and st.user_id = (select auth.uid())
  )
  or exists (
    select 1
    from public.assessments a
    join public.class_timetables ct
      on ct.school_id = a.school_id
     and ct.academic_session_id = a.academic_session_id
     and ct.class_id = a.class_id
     and ct.subject_id = a.subject_id
    join public.staff s
      on s.id = ct.staff_id
     and s.school_id = ct.school_id
    where a.id = assessment_scores.assessment_id
      and a.school_id = assessment_scores.school_id
      and s.user_id = (select auth.uid())
      and s.status = 'active'
      and public.has_school_role(a.school_id, array['teacher']::public.school_role[])
  )
);

drop policy if exists "authorized users can read assessments" on public.assessments;
create policy "authorized users can read assessments"
on public.assessments
as permissive
for select
to authenticated
using (
  public.has_school_role(school_id, array['admin']::public.school_role[])
  or exists (
    select 1
    from public.class_timetables ct
    join public.staff s
      on s.id = ct.staff_id
     and s.school_id = ct.school_id
    where ct.school_id = assessments.school_id
      and ct.academic_session_id = assessments.academic_session_id
      and ct.class_id = assessments.class_id
      and ct.subject_id = assessments.subject_id
      and s.user_id = (select auth.uid())
      and s.status = 'active'
      and public.has_school_role(assessments.school_id, array['teacher']::public.school_role[])
  )
  or exists (
    select 1
    from public.student_enrollments se
    join public.students st
      on st.id = se.student_id
     and st.school_id = se.school_id
    where se.school_id = assessments.school_id
      and se.class_id = assessments.class_id
      and se.academic_session_id = assessments.academic_session_id
      and (
        st.user_id = (select auth.uid())
        or public.parent_can_access_student(st.id)
      )
  )
);

drop policy if exists "authorized users can read assignment submissions" on public.assignment_submissions;
create policy "authorized users can read assignment submissions"
on public.assignment_submissions
as permissive
for select
to authenticated
using (
  public.parent_can_access_student(student_id)
  or exists (
    select 1
    from public.students st
    where st.id = assignment_submissions.student_id
      and st.school_id = assignment_submissions.school_id
      and st.user_id = (select auth.uid())
  )
  or exists (
    select 1
    from public.assignments a
    join public.staff s
      on s.id = a.staff_id
     and s.school_id = a.school_id
    where a.id = assignment_submissions.assignment_id
      and a.school_id = assignment_submissions.school_id
      and s.user_id = (select auth.uid())
      and s.status = 'active'
      and public.has_school_role(a.school_id, array['teacher']::public.school_role[])
  )
  or exists (
    select 1
    from public.assignments a
    join public.class_timetables ct
      on ct.school_id = a.school_id
     and ct.academic_session_id = a.academic_session_id
     and ct.class_id = a.class_id
     and ct.subject_id = a.subject_id
    join public.staff s
      on s.id = ct.staff_id
     and s.school_id = ct.school_id
    where a.id = assignment_submissions.assignment_id
      and a.school_id = assignment_submissions.school_id
      and s.user_id = (select auth.uid())
      and s.status = 'active'
      and public.has_school_role(a.school_id, array['teacher']::public.school_role[])
  )
);

drop policy if exists "authorized users can read assignments" on public.assignments;
create policy "authorized users can read assignments"
on public.assignments
as permissive
for select
to authenticated
using (
  public.has_school_role(school_id, array['admin']::public.school_role[])
  or exists (
    select 1
    from public.staff s
    where s.id = assignments.staff_id
      and s.school_id = assignments.school_id
      and s.user_id = (select auth.uid())
      and s.status = 'active'
      and public.has_school_role(assignments.school_id, array['teacher']::public.school_role[])
  )
  or exists (
    select 1
    from public.class_timetables ct
    join public.staff s
      on s.id = ct.staff_id
     and s.school_id = ct.school_id
    where ct.school_id = assignments.school_id
      and ct.academic_session_id = assignments.academic_session_id
      and ct.class_id = assignments.class_id
      and ct.subject_id = assignments.subject_id
      and s.user_id = (select auth.uid())
      and s.status = 'active'
      and public.has_school_role(assignments.school_id, array['teacher']::public.school_role[])
  )
  or (
    status = 'published'
    and exists (
      select 1
      from public.student_enrollments se
      join public.students st
        on st.id = se.student_id
       and st.school_id = se.school_id
      where se.school_id = assignments.school_id
        and se.class_id = assignments.class_id
        and se.academic_session_id = assignments.academic_session_id
        and se.status = 'active'
        and st.status = 'active'
        and (
          st.user_id = (select auth.uid())
          or public.parent_can_access_student(st.id)
        )
    )
  )
);

drop policy if exists "assigned active teachers can read exam answers" on public.online_exam_answers;
create policy "assigned active teachers can read exam answers"
on public.online_exam_answers
as permissive
for select
to authenticated
using (
  public.has_school_role(school_id, array['teacher']::public.school_role[])
  and exists (
    select 1
    from public.online_exam_attempts a
    join public.online_exams e
      on e.id = a.exam_id
     and e.school_id = a.school_id
    join public.teacher_assignments ta
      on ta.school_id = e.school_id
     and ta.academic_session_id = e.academic_session_id
     and ta.class_id = e.class_id
     and ta.subject_id = e.subject_id
    join public.staff s
      on s.id = ta.staff_id
     and s.school_id = ta.school_id
    where a.id = online_exam_answers.attempt_id
      and a.school_id = online_exam_answers.school_id
      and s.user_id = (select auth.uid())
      and s.status = 'active'
  )
);

drop policy if exists "assigned active teachers can read exam attempts" on public.online_exam_attempts;
create policy "assigned active teachers can read exam attempts"
on public.online_exam_attempts
as permissive
for select
to authenticated
using (
  public.has_school_role(school_id, array['teacher']::public.school_role[])
  and exists (
    select 1
    from public.online_exams e
    join public.teacher_assignments ta
      on ta.school_id = e.school_id
     and ta.academic_session_id = e.academic_session_id
     and ta.class_id = e.class_id
     and ta.subject_id = e.subject_id
    join public.staff s
      on s.id = ta.staff_id
     and s.school_id = ta.school_id
    where e.id = online_exam_attempts.exam_id
      and e.school_id = online_exam_attempts.school_id
      and s.user_id = (select auth.uid())
      and s.status = 'active'
  )
);

drop policy if exists "assigned active teachers can read exam questions" on public.online_exam_questions;
create policy "assigned active teachers can read exam questions"
on public.online_exam_questions
as permissive
for select
to authenticated
using (
  public.has_school_role(school_id, array['teacher']::public.school_role[])
  and exists (
    select 1
    from public.online_exams e
    join public.teacher_assignments ta
      on ta.school_id = e.school_id
     and ta.academic_session_id = e.academic_session_id
     and ta.class_id = e.class_id
     and ta.subject_id = e.subject_id
    join public.staff s
      on s.id = ta.staff_id
     and s.school_id = ta.school_id
    where e.id = online_exam_questions.exam_id
      and e.school_id = online_exam_questions.school_id
      and s.user_id = (select auth.uid())
      and s.status = 'active'
  )
);

-- Fail the migration if any of the targeted teacher read policies lost its
-- academic-session predicate during future edits.
do $$
declare
  v_policy record;
begin
  for v_policy in
    select tablename, policyname, qual
    from pg_policies
    where schemaname = 'public'
      and (tablename, policyname) in (
        ('assessment_scores', 'authorized users can read assessment scores'),
        ('assessments', 'authorized users can read assessments'),
        ('assignment_submissions', 'authorized users can read assignment submissions'),
        ('assignments', 'authorized users can read assignments'),
        ('online_exam_answers', 'assigned active teachers can read exam answers'),
        ('online_exam_attempts', 'assigned active teachers can read exam attempts'),
        ('online_exam_questions', 'assigned active teachers can read exam questions')
      )
  loop
    if v_policy.qual is null or position('academic_session_id' in v_policy.qual) = 0 then
      raise exception 'Missing academic-session predicate on %.%', v_policy.tablename, v_policy.policyname;
    end if;
  end loop;
end;
$$;
