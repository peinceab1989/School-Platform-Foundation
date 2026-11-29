-- Persistent, concurrency-safe throttling for public and authenticated Ask RESA requests.
-- Only the service role can read or write fingerprints; raw IP addresses are never stored.
create table if not exists public.resa_public_ask_rate_limits (
  id bigint generated always as identity primary key,
  fingerprint_hash text not null check (fingerprint_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);

create index if not exists resa_public_ask_rate_limits_lookup
  on public.resa_public_ask_rate_limits(fingerprint_hash, created_at desc);
create index if not exists resa_public_ask_rate_limits_created_at
  on public.resa_public_ask_rate_limits(created_at);

alter table public.resa_public_ask_rate_limits enable row level security;
revoke all on public.resa_public_ask_rate_limits from public, anon, authenticated;
grant all on public.resa_public_ask_rate_limits to service_role;
grant usage, select on sequence public.resa_public_ask_rate_limits_id_seq to service_role;

create or replace function public.resa_public_ask_consume_rate_limit(
  p_fingerprint_hash text,
  p_max integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
set search_path = ''
as $function$
declare
  current_count integer;
begin
  if p_fingerprint_hash is null or p_fingerprint_hash !~ '^[0-9a-f]{64}
    raise exception 'Invalid rate limit request';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_fingerprint_hash, 0));
  select count(*)::integer into current_count
  from public.resa_public_ask_rate_limits
  where fingerprint_hash = p_fingerprint_hash
    and created_at >= now() - make_interval(secs => p_window_seconds);

  if current_count >= p_max then
    return false;
  end if;

  insert into public.resa_public_ask_rate_limits(fingerprint_hash)
  values (p_fingerprint_hash);

  -- Bound cleanup work while reclaiming stale fingerprints from inactive clients.
  with expired as (
    select id
    from public.resa_public_ask_rate_limits
    where created_at < now() - interval '1 day'
    order by created_at
    limit 500
  )
  delete from public.resa_public_ask_rate_limits as rate_limit
  where rate_limit.id in (select id from expired);
  return true;
end;
$function$;

revoke all on function public.resa_public_ask_consume_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.resa_public_ask_consume_rate_limit(text, integer, integer)
  to service_role;

     or p_max is null or p_max < 1 or p_max > 1000
     or p_window_seconds is null or p_window_seconds < 1 or p_window_seconds > 86400 then
    raise exception 'Invalid rate limit request';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_fingerprint_hash, 0));
  select count(*)::integer into current_count
  from public.resa_public_ask_rate_limits
  where fingerprint_hash = p_fingerprint_hash
    and created_at >= now() - make_interval(secs => p_window_seconds);

  if current_count >= p_max then
    return false;
  end if;

  insert into public.resa_public_ask_rate_limits(fingerprint_hash)
  values (p_fingerprint_hash);

  delete from public.resa_public_ask_rate_limits
  where fingerprint_hash = p_fingerprint_hash
    and created_at < now() - interval '1 day';
  return true;
end;
$function$;

revoke all on function public.resa_public_ask_consume_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.resa_public_ask_consume_rate_limit(text, integer, integer)
  to service_role;
