-- Enforce a bounded, typed page-section document at the database boundary.
create or replace function public.resa_page_layout_is_valid(p_layout jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $function$
declare
  v_section jsonb;
  v_type text;
  v_image_url text;
  v_button_url text;
  v_key text;
begin
  if p_layout is null or jsonb_typeof(p_layout) <> 'array' then
    return false;
  end if;
  if jsonb_array_length(p_layout) > 40 or pg_column_size(p_layout) > 200000 then
    return false;
  end if;

  for v_section in select value from jsonb_array_elements(p_layout) as sections(value)
  loop
    if jsonb_typeof(v_section) <> 'object'
       or (v_section - array['id','type','title','body','imageUrl','imageAlt','buttonLabel','buttonUrl']::text[]) <> '{}'::jsonb then
      return false;
    end if;

    foreach v_key in array array['id','type','title','body','imageUrl','imageAlt','buttonLabel','buttonUrl']
    loop
      if v_section ? v_key and jsonb_typeof(v_section -> v_key) not in ('string','null') then
        return false;
      end if;
    end loop;

    v_type := v_section ->> 'type';
    if v_type is null or v_type not in ('hero','text','image','cta') then return false; end if;
    if length(coalesce(v_section ->> 'id','')) > 100
       or length(coalesce(v_section ->> 'title','')) > 160
       or length(coalesce(v_section ->> 'body','')) > 4000
       or length(coalesce(v_section ->> 'imageAlt','')) > 180
       or length(coalesce(v_section ->> 'buttonLabel','')) > 60
       or length(coalesce(v_section ->> 'imageUrl','')) > 2048
       or length(coalesce(v_section ->> 'buttonUrl','')) > 500 then
      return false;
    end if;

    v_image_url := coalesce(v_section ->> 'imageUrl','');
    if v_image_url <> '' and v_image_url !~ '^https://[^[:space:]]+$' then
      return false;
    end if;

    v_button_url := coalesce(v_section ->> 'buttonUrl','');
    if v_button_url <> ''
       and not (
         (left(v_button_url,1) = '/' and left(v_button_url,2) <> '//')
         or v_button_url ~ '^https://[^[:space:]]+$'
       ) then
      return false;
    end if;
  end loop;

  return true;
end;
$function$;

revoke all on function public.resa_page_layout_is_valid(jsonb) from public;
grant execute on function public.resa_page_layout_is_valid(jsonb) to anon, authenticated, service_role;

alter table public.public_website_content
  drop constraint if exists public_website_content_page_layout_array_check;
alter table public.public_website_content
  drop constraint if exists public_website_content_page_layout_valid_check;
alter table public.public_website_content
  add constraint public_website_content_page_layout_valid_check
  check (public.resa_page_layout_is_valid(page_layout));
