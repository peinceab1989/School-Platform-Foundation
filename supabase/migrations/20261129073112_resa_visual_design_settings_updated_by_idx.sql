-- Cover the optional audit-user foreign key on the one-row-per-school design settings table.
create index if not exists resa_visual_design_settings_updated_by_idx
  on public.resa_visual_design_settings (updated_by)
  where updated_by is not null;
