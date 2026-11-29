-- Enforce the RESA visual-builder switches in Postgres, not only in the browser.
-- Turning a builder off never changes or removes its already-published theme.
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
      ) then
      raise exception 'The RESA portal visual builder is disabled.';
    end if;
  end if;
  return new;
end;
$function$;

revoke all on function public.enforce_resa_visual_design_switches() from public;

drop trigger if exists enforce_resa_visual_design_switches on public.resa_visual_design_settings;
create trigger enforce_resa_visual_design_switches
  before update on public.resa_visual_design_settings
  for each row execute function public.enforce_resa_visual_design_switches();

create or replace function public.enforce_resa_public_visual_theme_switches()
returns trigger
language plpgsql
set search_path = ''
as $function$
declare
  controls record;
begin
  select builder_enabled, website_builder_enabled, portal_builder_enabled
    into controls
    from public.resa_visual_design_settings
    where school_id = new.school_id;

  if not found then
    raise exception 'Save the RESA visual builder controls before publishing a theme.';
  end if;

  if tg_op = 'INSERT' then
    if new.website_theme <> '{}'::jsonb
      and not (controls.builder_enabled and controls.website_builder_enabled) then
      raise exception 'The RESA website visual builder is disabled.';
    end if;
    if new.portal_theme <> '{}'::jsonb
      and not (controls.builder_enabled and controls.portal_builder_enabled) then
      raise exception 'The RESA portal visual builder is disabled.';
    end if;
  else
    if new.website_theme is distinct from old.website_theme
      and not (controls.builder_enabled and controls.website_builder_enabled) then
      raise exception 'The RESA website visual builder is disabled.';
    end if;
    if new.portal_theme is distinct from old.portal_theme
      and not (controls.builder_enabled and controls.portal_builder_enabled) then
      raise exception 'The RESA portal visual builder is disabled.';
    end if;
  end if;

  return new;
end;
$function$;

revoke all on function public.enforce_resa_public_visual_theme_switches() from public;

drop trigger if exists enforce_resa_public_visual_theme_switches on public.resa_public_visual_themes;
create trigger enforce_resa_public_visual_theme_switches
  before insert or update on public.resa_public_visual_themes
  for each row execute function public.enforce_resa_public_visual_theme_switches();
