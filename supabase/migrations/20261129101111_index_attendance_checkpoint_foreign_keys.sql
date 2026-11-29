-- Targeted FK indexes for the active attendance checkpoint workflow.
-- The table currently contains a few hundred rows and is used by daily
-- attendance processing; these indexes support FK lookups and parent/staff
-- record maintenance without changing any school data or access policies.

create index if not exists attendance_checkpoint_alerts_student_id_fk_idx
  on public.attendance_checkpoint_alerts (student_id)
  where student_id is not null;

create index if not exists attendance_checkpoint_alerts_staff_id_fk_idx
  on public.attendance_checkpoint_alerts (staff_id)
  where staff_id is not null;

create index if not exists attendance_checkpoint_alerts_acknowledged_by_fk_idx
  on public.attendance_checkpoint_alerts (acknowledged_by)
  where acknowledged_by is not null;
