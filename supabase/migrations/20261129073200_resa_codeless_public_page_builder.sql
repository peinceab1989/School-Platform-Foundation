-- RESA no-code public page sections.
-- Existing title/body/image fields remain supported as a backwards-compatible fallback.
alter table public.public_website_content
  add column if not exists page_layout jsonb not null default '[]'::jsonb;

alter table public.public_website_content
  drop constraint if exists public_website_content_page_layout_array_check;
alter table public.public_website_content
  add constraint public_website_content_page_layout_array_check
  check (
    jsonb_typeof(page_layout) = 'array'
    and jsonb_array_length(page_layout) <= 40
  );

comment on column public.public_website_content.page_layout is
  'Optional no-code page section blocks. Only validated presentation data is rendered; existing plain-text body remains a backwards-compatible fallback.';

drop function if exists public.get_resa_website_content_v2(text, text);

create function public.get_resa_website_content_v2(
  p_content_type text default null,
  p_slug text default null
)
returns table(
  id uuid,
  content_type text,
  title text,
  slug text,
  summary text,
  body text,
  image_url text,
  image_alt text,
  video_url text,
  seo_title text,
  seo_description text,
  published_at timestamptz,
  sort_order integer,
  page_layout jsonb
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    c.id,
    c.content_type,
    c.title,
    c.slug,
    c.summary,
    c.body,
    c.image_url,
    c.image_alt,
    c.video_url,
    c.seo_title,
    c.seo_description,
    c.published_at,
    c.sort_order,
    c.page_layout
  from public.public_website_content as c
  where c.school_id = '469a9ed9-8e6c-45b8-a76c-89536adb1d3d'::uuid
    and c.is_published = true
    and (c.published_at is null or c.published_at <= now())
    and (c.expires_at is null or c.expires_at > now())
    and (p_content_type is null or c.content_type = p_content_type)
    and (p_slug is null or c.slug = p_slug)
  order by c.sort_order, c.published_at desc nulls last;
$function$;

revoke all on function public.get_resa_website_content_v2(text, text) from public;
grant execute on function public.get_resa_website_content_v2(text, text) to anon, authenticated;

comment on function public.get_resa_website_content_v2(text, text) is
  'Public RESA website content endpoint. Returns only published, currently active content and validated presentation blocks for the fixed RESA school; never returns drafts or unpublished rows.';
