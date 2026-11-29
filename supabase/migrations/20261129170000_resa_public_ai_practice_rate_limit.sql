-- Public RESA AI practice generation quota.
-- Store only a one-way hash of the network IP; no raw address is retained.
create table if not exists public.resa_public_ai_practice_rate_limits (
  ip_hash text primary key check (ip_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0 check (request_count >= 0),
  updated_at timestamptz not null default now()
);

alter table public.resa_public_ai_practice_rate_limits enable row level security;
revoke all on table public.resa_public_ai_practice_rate_limits from public, anon, authenticated;
grant all on table public.resa_public_ai_practice_rate_limits to service_role;

create or replace function public.resa_consume_public_ai_practice_quota(p_ip_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then
    return false;
  end if;

  delete from public.resa_public_ai_practice_rate_limits
  where updated_at < now() - interval '2 days';

  insert into public.resa_public_ai_practice_rate_limits
    (ip_hash, window_started_at, request_count, updated_at)
  values (p_ip_hash, now(), 1, now())
  on conflict (ip_hash) do update
  set window_started_at = case
        when public.resa_public_ai_practice_rate_limits.window_started_at < now() - interval '15 minutes'
        then now()
        else public.resa_public_ai_practice_rate_limits.window_started_at
      end,
      request_count = case
        when public.resa_public_ai_practice_rate_limits.window_started_at < now() - interval '15 minutes'
        then 1
        else public.resa_public_ai_practice_rate_limits.request_count + 1
      end,
      updated_at = now()
  returning request_count into v_count;

  return v_count <= 5;
end;
$$;

revoke all on function public.resa_consume_public_ai_practice_quota(text) from public, anon, authenticated;
grant execute on function public.resa_consume_public_ai_practice_quota(text) to service_role;
