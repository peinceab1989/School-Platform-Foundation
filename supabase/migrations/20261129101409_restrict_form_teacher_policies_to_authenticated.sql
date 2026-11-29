-- These policies all require a signed-in RESA role through has_school_role().
-- Restrict their target role from PUBLIC to authenticated without changing
-- the existing row predicates or staff/admin access semantics.

alter policy "Admins manage form teacher assignments"
  on public.class_form_teachers to authenticated;

alter policy "Assigned form teachers can read own assignments"
  on public.class_form_teachers to authenticated;

alter policy "Assigned form teachers can delete class attendance"
  on public.student_attendance to authenticated;

alter policy "Assigned form teachers can read class attendance"
  on public.student_attendance to authenticated;

alter policy "Assigned form teachers can record class attendance"
  on public.student_attendance to authenticated;

alter policy "Assigned form teachers can update class attendance"
  on public.student_attendance to authenticated;
