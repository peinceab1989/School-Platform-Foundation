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
    (select public.is_nexus_owner())
    or (select public.has_school_role(school_id, array['admin']::public.school_role[]))
  );

drop policy if exists "RESA administrators create visual design settings" on public.resa_visual_design_settings;
create policy "RESA administrators create visual design settings"
  on public.resa_visual_design_settings for insert to authenticated
  with check (
    (select public.is_nexus_owner())
    or (select public.has_school_role(school_id, array['admin']::public.school_role[]))
  );

drop policy if exists "RESA administrators update visual design settings" on public.resa_visual_design_settings;
create policy "RESA administrators update visual design settings"
  on public.resa_visual_design_settings for update to authenticated
  using (
    (select public.is_nexus_owner())
    or (select public.has_school_role(school_id, array['admin']::public.school_role[]))
  )
  with check (
    (select public.is_nexus_owner())
    or (select public.has_school_role(school_id, array['admin']::public.school_role[]))
  );

-- This second table contains published presentation-only data and nothing else.
-- Public and signed-in portal users can read it; only school administrators can publish to it.
create table if not exists public.resa_public_visual_themes (
  school_id uuid primary key references public.schools(id) on delete cascade,
  website_theme jsonb not null default '{}'::jsonb,
  portal_theme jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.resa_public_visual_themes enable row level security;
revoke all on table public.resa_public_visual_themes from anon, authenticated;
grant select on table public.resa_public_visual_themes to anon, authenticated;
grant insert, update on table public.resa_public_visual_themes to authenticated;

drop policy if exists "Public users read published RESA visual themes" on public.resa_public_visual_themes;
create policy "Public users read published RESA visual themes"
  on public.resa_public_visual_themes for select to anon, authenticated
  using (true);

drop policy if exists "RESA administrators publish visual themes" on public.resa_public_visual_themes;
create policy "RESA administrators publish visual themes"
  on public.resa_public_visual_themes for insert to authenticated
  with check (
    (select public.is_nexus_owner())
    or (select public.has_school_role(school_id, array['admin']::public.school_role[]))
  );

drop policy if exists "RESA administrators update published visual themes" on public.resa_public_visual_themes;
create policy "RESA administrators update published visual themes"
  on public.resa_public_visual_themes for update to authenticated
  using (
    (select public.is_nexus_owner())
    or (select public.has_school_role(school_id, array['admin']::public.school_role[]))
  )
  with check (
    (select public.is_nexus_owner())
    or (select public.has_school_role(school_id, array['admin']::public.school_role[]))
  );

comment on table public.resa_visual_design_settings is
  'RESA proprietor/admin-controlled visual design settings. Draft and published design JSON are isolated from operational school records. Builder switches default off.';
comment on table public.resa_public_visual_themes is
  'Public, presentation-only RESA themes. Contains published theme tokens only; no drafts, access controls, user information or operational school data.';
