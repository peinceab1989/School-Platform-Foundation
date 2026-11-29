-- The website page-section builder must obey the proprietor's master and website switches.
-- Traditional text-based CMS editing remains available when the visual builder is off.
create or replace function public.enforce_resa_codeless_page_builder_switch()
returns trigger
language plpgsql
set search_path = ''
as $function$
declare
  v_enabled boolean := false;
begin
  if tg_op = 'INSERT' then
    if coalesce(new.page_layout, '[]'::jsonb) = '[]'::jsonb then
      return new;
    end if;
  elsif new.page_layout is not distinct from old.page_layout then
    return new;
  end if;

  select coalesce(s.builder_enabled and s.website_builder_enabled, false)
    into v_enabled
    from public.resa_visual_design_settings as s
    where s.school_id = new.school_id;

  if not coalesce(v_enabled, false) then
    raise exception 'The RESA website visual builder is disabled. Enable it in Visual Design Studio before changing page sections.';
  end if;

  return new;
end;
$function$;

revoke all on function public.enforce_resa_codeless_page_builder_switch() from public;

drop trigger if exists enforce_resa_codeless_page_builder_switch on public.public_website_content;
create trigger enforce_resa_codeless_page_builder_switch
  before insert or update of page_layout on public.public_website_content
  for each row execute function public.enforce_resa_codeless_page_builder_switch();
