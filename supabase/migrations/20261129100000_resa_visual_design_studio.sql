-- RESA Visual Design Studio: additive, school-scoped theme settings.
-- The builder starts disabled. Published themes remain live when editing is disabled.
create table if not exists public.resa_visual_design_settings (
  school_id uuid primary key references public.schools(id) on delete cascade,
  builder_enabled boolean not null default false,
  website_builder_enabled boolean not null default false,
  portal_builder_enabled boolean not null default false,
  website_draft jsonb not null default '{}'::jsonb,
  portal_draft jsonb not null default '{}'::jsonb,
  website_published jsonb not null default '{}'::jsonb,
  portal_published jsonb not null default '{}'::jsonb,
  published_at timestamptz,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

alter table public.resa_visual_design_settings enable row level security;

revoke all on table public.resa_visual_design_settings from anon, authenticated;
grant select, insert, update on table public.resa_visual_design_settings to authenticated;

drop policy if exists "RESA administrators read visual design settings" on public.resa_visual_design_settings;
create policy "RESA administrators read visual design settings"
  on public.resa_visual_design_settings for select to authenticated
  using (
    public.is_nexus_owner()
    or public.has_school_role(school_id, array['admin']::public.school_role[])
  );

drop policy if exists "RESA administrators create visual design settings" on public.resa_visual_design_settings;
create policy "RESA administrators create visual design settings"
  on public.resa_visual_design_settings for insert to authenticated
  with check (
    public.is_nexus_owner()
    or public.has_school_role(school_id, array['admin']::public.school_role[])
  );

drop policy if exists "RESA administrators update visual design settings" on public.resa_visual_design_settings;
create policy "RESA administrators update visual design settings"
  on public.resa_visual_design_settings for update to authenticated
  using (
    public.is_nexus_owner()
    or public.has_school_role(school_id, array['admin']::public.school_role[])
  )
  with check (
    public.is_nexus_owner()
    or public.has_school_role(school_id, array['admin']::public.school_role[])
  );

comment on table public.resa_visual_design_settings is
  'RESA proprietor/admin-controlled visual design settings. Draft and published design JSON are isolated from operational school records. Builder switches default off.';

create or replace function public.get_resa_visual_theme(p_surface text default 'website')
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  select case
    when p_surface = 'website' then coalesce(s.website_published, '{}'::jsonb)
    when p_surface = 'portal' then coalesce(s.portal_published, '{}'::jsonb)
    else '{}'::jsonb
  end
  from public.resa_visual_design_settings as s
  where s.school_id = '469a9ed9-8e6c-45b8-a76c-89536adb1d3d'::uuid
  limit 1;
$function$;

revoke all on function public.get_resa_visual_theme(text) from public;
grant execute on function public.get_resa_visual_theme(text) to anon, authenticated;

comment on function public.get_resa_visual_theme(text) is
  'Returns only the published visual theme for the public RESA website or portal. Does not expose drafts, feature switches, users, or school operational data.';
