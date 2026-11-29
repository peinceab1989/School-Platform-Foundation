-- Remove overlapping legacy teacher policies whose OR semantics allowed
-- weaker checks than the current-session, active-staff policies.
drop policy if exists "teachers can read results for assigned subjects"
  on public.student_subject_results;
drop policy if exists "assigned teachers can read subject scores"
  on public.student_subject_results;

create policy "assigned teachers can read subject scores"
on public.student_subject_results
for select to authenticated
using (
  public.has_school_role(school_id, array['teacher']::public.school_role[])
  and exists (
    select 1
    from public.teacher_assignments ta
    join public.staff st
      on st.id = ta.staff_id
     and st.school_id = ta.school_id
    join public.student_term_results tr
      on tr.school_id = ta.school_id
     and tr.class_id = ta.class_id
     and tr.academic_session_id = ta.academic_session_id
     and tr.id = student_subject_results.term_result_id
     and tr.student_id = student_subject_results.student_id
    where ta.school_id = student_subject_results.school_id
      and ta.subject_id = student_subject_results.subject_id
      and st.user_id = (select auth.uid())
      and st.status = 'active'
  )
);

drop policy if exists "teachers can create results for assigned subjects"
  on public.student_subject_results;
drop policy if exists "teachers can update results for assigned subjects"
  on public.student_subject_results;

drop policy if exists "teachers can create assigned class term result drafts"
  on public.student_term_results;
drop policy if exists "teachers can update assigned class term result drafts"
  on public.student_term_results;
drop policy if exists "teachers can read assigned class term results"
  on public.student_term_results;

create policy "teachers can read assigned class term results"
on public.student_term_results
for select to authenticated
using (
  public.has_school_role(school_id, array['teacher']::public.school_role[])
  and exists (
    select 1
    from public.teacher_assignments ta
    join public.staff st
      on st.id = ta.staff_id
     and st.school_id = ta.school_id
    where ta.school_id = student_term_results.school_id
      and ta.class_id = student_term_results.class_id
      and ta.academic_session_id = student_term_results.academic_session_id
      and st.user_id = (select auth.uid())
      and st.status = 'active'
  )
);

-- Guard the retained policy definitions so future edits cannot silently
-- reintroduce the weaker legacy alternatives.
do $$
declare
  v_policy record;
begin
  for v_policy in
    select tablename, policyname, coalesce(with_check, qual, '') as expression
    from pg_policies
    where schemaname = 'public'
      and (
        (tablename = 'student_subject_results' and policyname in (
          'assigned teachers can read subject scores',
          'assigned teachers can add scores before publication',
          'assigned teachers can update scores before publication'
        ))
        or
        (tablename = 'student_term_results' and policyname in (
          'assigned teachers can create draft term results',
          'assigned teachers can update unapproved term results',
          'teachers can read assigned class term results'
        ))
      )
  loop
    if position('COALESCE' in upper(v_policy.expression)) > 0
      or position('st.status' in v_policy.expression) = 0
      or position('auth.uid' in v_policy.expression) = 0 then
      raise exception 'Teacher result policy %.% failed the active-session identity guard', v_policy.tablename, v_policy.policyname;
    end if;
  end loop;
end;
$$;