-- Centralize the current-session/active-staff/subject-assignment guard used
-- by teacher-facing assessment and results policies. This keeps historical
-- records visible to administrators and linked families/students, not former
-- session teachers.
create or replace function public.resa_teacher_has_current_assignment(
  p_school_id uuid,
  p_academic_session_id uuid,
  p_class_id uuid,
  p_subject_id uuid default null
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select (select auth.uid()) is not null
    and public.has_school_role(
      p_school_id,
      array['teacher']::public.school_role[]
    )
    and exists (
      select 1
      from public.academic_sessions as session
      where session.id = p_academic_session_id
        and session.school_id = p_school_id
        and session.is_current = true
    )
    and exists (
      select 1
      from public.teacher_assignments as assignment
      join public.staff as staff_member
        on staff_member.id = assignment.staff_id
       and staff_member.school_id = assignment.school_id
      where assignment.school_id = p_school_id
        and assignment.academic_session_id = p_academic_session_id
        and assignment.class_id = p_class_id
        and (p_subject_id is null or assignment.subject_id = p_subject_id)
        and staff_member.user_id = (select auth.uid())
        and staff_member.status = 'active'
    );
$function$;

revoke all on function public.resa_teacher_has_current_assignment(uuid, uuid, uuid, uuid)
  from public, anon;
grant execute on function public.resa_teacher_has_current_assignment(uuid, uuid, uuid, uuid)
  to authenticated;

-- Subject results: teachers need a current-session assignment for the exact
-- class/subject and a matching student term-result row.
drop policy if exists "assigned teachers can read subject scores" on public.student_subject_results;
create policy "assigned teachers can read subject scores"
on public.student_subject_results
for select to authenticated
using (
  exists (
    select 1
    from public.student_term_results as term_result
    where term_result.id = student_subject_results.term_result_id
      and term_result.school_id = student_subject_results.school_id
      and term_result.student_id = student_subject_results.student_id
      and public.resa_teacher_has_current_assignment(
        term_result.school_id,
        term_result.academic_session_id,
        term_result.class_id,
        student_subject_results.subject_id
      )
  )
);

drop policy if exists "assigned teachers can add scores before publication" on public.student_subject_results;
create policy "assigned teachers can add scores before publication"
on public.student_subject_results
for insert to authenticated
with check (
  exists (
    select 1
    from public.student_term_results as term_result
    where term_result.id = student_subject_results.term_result_id
      and term_result.school_id = student_subject_results.school_id
      and term_result.student_id = student_subject_results.student_id
      and term_result.workflow_status in ('draft', 'submitted')
      and public.resa_teacher_has_current_assignment(
        term_result.school_id,
        term_result.academic_session_id,
        term_result.class_id,
        student_subject_results.subject_id
      )
  )
);

drop policy if exists "assigned teachers can update scores before publication" on public.student_subject_results;
create policy "assigned teachers can update scores before publication"
on public.student_subject_results
for update to authenticated
using (
  exists (
    select 1
    from public.student_term_results as term_result
    where term_result.id = student_subject_results.term_result_id
      and term_result.school_id = student_subject_results.school_id
      and term_result.student_id = student_subject_results.student_id
      and term_result.workflow_status in ('draft', 'submitted')
      and public.resa_teacher_has_current_assignment(
        term_result.school_id,
        term_result.academic_session_id,
        term_result.class_id,
        student_subject_results.subject_id
      )
  )
)
with check (
  exists (
    select 1
    from public.student_term_results as term_result
    where term_result.id = student_subject_results.term_result_id
      and term_result.school_id = student_subject_results.school_id
      and term_result.student_id = student_subject_results.student_id
      and term_result.workflow_status in ('draft', 'submitted')
      and public.resa_teacher_has_current_assignment(
        term_result.school_id,
        term_result.academic_session_id,
        term_result.class_id,
        student_subject_results.subject_id
      )
  )
);

-- Term results: assigned teachers may read/prepare only current-session
-- records, and may not set approval/publication metadata.
drop policy if exists "teachers can read assigned class term results" on public.student_term_results;
create policy "teachers can read assigned class term results"
on public.student_term_results
for select to authenticated
using (
  public.resa_teacher_has_current_assignment(
    school_id, academic_session_id, class_id, null
  )
);

drop policy if exists "assigned teachers can create draft term results" on public.student_term_results;
create policy "assigned teachers can create draft term results"
on public.student_term_results
for insert to authenticated
with check (
  workflow_status in ('draft', 'submitted')
  and approved_by is null
  and approved_at is null
  and published_by is null
  and published_at is null
  and public.resa_teacher_has_current_assignment(
    school_id, academic_session_id, class_id, null
  )
);

drop policy if exists "assigned teachers can update unapproved term results" on public.student_term_results;
create policy "assigned teachers can update unapproved term results"
on public.student_term_results
for update to authenticated
using (
  workflow_status in ('draft', 'submitted')
  and public.resa_teacher_has_current_assignment(
    school_id, academic_session_id, class_id, null
  )
)
with check (
  workflow_status in ('draft', 'submitted')
  and approved_by is null
  and approved_at is null
  and published_by is null
  and published_at is null
  and public.resa_teacher_has_current_assignment(
    school_id, academic_session_id, class_id, null
  )
);

-- Practical assessments and scores: remove the older timetable-only teacher
-- read alternatives. The explicit teacher policy below now requires a current
-- session and an active matching teacher assignment. Student and linked-parent
-- visibility remains unchanged.
drop policy if exists "authorized users can read assessments" on public.assessments;
create policy "authorized users can read assessments"
on public.assessments
for select to authenticated
using (
  public.has_school_role(school_id, array['admin']::public.school_role[])
  or exists (
    select 1
    from public.student_enrollments as enrollment
    join public.students as student
      on student.id = enrollment.student_id
     and student.school_id = enrollment.school_id
    where enrollment.school_id = assessments.school_id
      and enrollment.class_id = assessments.class_id
      and enrollment.academic_session_id = assessments.academic_session_id
      and (
        student.user_id = (select auth.uid())
        or public.parent_can_access_student(student.id)
      )
  )
);

drop policy if exists "assigned teachers can read practical assessments" on public.assessments;
create policy "assigned teachers can read practical assessments"
on public.assessments
for select to authenticated
using (
  public.resa_teacher_has_current_assignment(
    school_id, academic_session_id, class_id, subject_id
  )
);

drop policy if exists "authorized users can read assessment scores" on public.assessment_scores;
create policy "authorized users can read assessment scores"
on public.assessment_scores
for select to authenticated
using (
  public.parent_can_access_student(student_id)
  or exists (
    select 1
    from public.students as student
    where student.id = assessment_scores.student_id
      and student.school_id = assessment_scores.school_id
      and student.user_id = (select auth.uid())
  )
);

drop policy if exists "assigned teachers can read practical assessment scores" on public.assessment_scores;
create policy "assigned teachers can read practical assessment scores"
on public.assessment_scores
for select to authenticated
using (
  exists (
    select 1
    from public.assessments as assessment
    where assessment.id = assessment_scores.assessment_id
      and assessment.school_id = assessment_scores.school_id
      and public.resa_teacher_has_current_assignment(
        assessment.school_id,
        assessment.academic_session_id,
        assessment.class_id,
        assessment.subject_id
      )
  )
);

-- CBT teacher visibility and authoring follow the same current-session rule.
drop policy if exists "assigned active teachers can read exam attempts" on public.online_exam_attempts;
create policy "assigned active teachers can read exam attempts"
on public.online_exam_attempts
for select to authenticated
using (
  exists (
    select 1
    from public.online_exams as exam
    where exam.id = online_exam_attempts.exam_id
      and exam.school_id = online_exam_attempts.school_id
      and public.resa_teacher_has_current_assignment(
        exam.school_id,
        exam.academic_session_id,
        exam.class_id,
        exam.subject_id
      )
  )
);

drop policy if exists "assigned active teachers can manage assigned exam questions" on public.online_exam_questions;
create policy "assigned active teachers can manage assigned exam questions"
on public.online_exam_questions
for all to authenticated
using (
  exists (
    select 1
    from public.online_exams as exam
    where exam.id = online_exam_questions.exam_id
      and exam.school_id = online_exam_questions.school_id
      and public.resa_teacher_has_current_assignment(
        exam.school_id,
        exam.academic_session_id,
        exam.class_id,
        exam.subject_id
      )
  )
)
with check (
  exists (
    select 1
    from public.online_exams as exam
    where exam.id = online_exam_questions.exam_id
      and exam.school_id = online_exam_questions.school_id
      and public.resa_teacher_has_current_assignment(
        exam.school_id,
        exam.academic_session_id,
        exam.class_id,
        exam.subject_id
      )
  )
);

drop policy if exists "assigned active teachers can read exam questions" on public.online_exam_questions;

drop policy if exists "assigned active teachers can manage assigned online exams" on public.online_exams;
create policy "assigned active teachers can manage assigned online exams"
on public.online_exams
for all to authenticated
using (
  public.resa_teacher_has_current_assignment(
    school_id, academic_session_id, class_id, subject_id
  )
)
with check (
  public.resa_teacher_has_current_assignment(
    school_id, academic_session_id, class_id, subject_id
  )
);

-- Guard against accidentally losing the current-session condition in future edits.
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname='public'
      and tablename='student_subject_results'
      and policyname='assigned teachers can read subject scores'
      and position('resa_teacher_has_current_assignment' in coalesce(qual,'')) > 0
  ) then
    raise exception 'Current-session subject-result policy validation failed';
  end if;
  if not exists (
    select 1 from pg_policies
    where schemaname='public'
      and tablename='online_exams'
      and policyname='assigned active teachers can manage assigned online exams'
      and position('resa_teacher_has_current_assignment' in coalesce(qual,'')) > 0
  ) then
    raise exception 'Current-session CBT policy validation failed';
  end if;
end;
$$;
