-- Add a school-admin-controlled, role-specific admin dashboard arrangement.
alter table public.resa_visual_design_settings
  add column if not exists admin_dashboard_layout jsonb not null
  default '{"hidden":[],"order":[]}'::jsonb;

alter table public.resa_visual_design_settings
  drop constraint if exists resa_visual_design_admin_dashboard_layout_check;
alter table public.resa_visual_design_settings
  add constraint resa_visual_design_admin_dashboard_layout_check
  check (
    jsonb_typeof(admin_dashboard_layout) = 'object'
    and jsonb_typeof(coalesce(admin_dashboard_layout->'hidden', '[]'::jsonb)) = 'array'
    and jsonb_typeof(coalesce(admin_dashboard_layout->'order', '[]'::jsonb)) = 'array'
    and jsonb_array_length(coalesce(admin_dashboard_layout->'hidden', '[]'::jsonb)) <= 100
    and jsonb_array_length(coalesce(admin_dashboard_layout->'order', '[]'::jsonb)) <= 100
  );

create or replace function public.enforce_resa_visual_design_switches()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if tg_op = 'UPDATE' then
    if (not new.builder_enabled or not new.website_builder_enabled)
      and (
        new.website_draft is distinct from old.website_draft
        or new.website_published is distinct from old.website_published
      ) then
      raise exception 'The RESA website visual builder is disabled.';
    end if;

    if (not new.builder_enabled or not new.portal_builder_enabled)
      and (
        new.portal_draft is distinct from old.portal_draft
        or new.portal_published is distinct from old.portal_published
        or new.admin_dashboard_layout is distinct from old.admin_dashboard_layout
      ) then
      raise exception 'The RESA portal visual builder is disabled.';
    end if;
  end if;
  return new;
end;
$function$;

revoke all on function public.enforce_resa_visual_design_switches() from public;
