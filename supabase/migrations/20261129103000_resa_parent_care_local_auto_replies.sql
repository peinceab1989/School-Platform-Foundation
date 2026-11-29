-- Keep the public module inventory aligned with the newly registered direct route.
update public.nexus_module_controls
set settings = jsonb_set(
  jsonb_set(coalesce(settings,'{}'::jsonb), '{route}', to_jsonb('/ask-resa'::text), true),
  '{enforcement_note}',
  to_jsonb('The global Ask RESA widget and the direct /ask-resa public route both check the public module gate before opening.'::text),
  true
)
where module_key = 'resa_public_ask';

-- Add a service-only audit/deduplication ledger for narrowly scoped parent-care replies.
-- No client role can read or write this table. The Edge Function and its service-only
-- claim RPC are the only paths that may create response events.

create table if not exists public.resa_parent_care_ai_responses (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  conversation_id uuid not null references public.resa_chat_conversations(id) on delete cascade,
  source_message_id uuid not null unique references public.resa_chat_messages(id) on delete cascade,
  parent_user_id uuid not null references auth.users(id) on delete cascade,
  responder_admin_id uuid references auth.users(id) on delete set null,
  response_message_id uuid references public.resa_chat_messages(id) on delete set null,
  response_topic text not null default 'general',
  status text not null default 'processing'
    check (status in ('processing','sent','escalated','failed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists resa_parent_care_ai_responses_parent_created_idx
  on public.resa_parent_care_ai_responses(parent_user_id, created_at desc);

create index if not exists resa_parent_care_ai_responses_conversation_created_idx
  on public.resa_parent_care_ai_responses(conversation_id, created_at desc);

create index if not exists resa_parent_care_ai_responses_responder_admin_idx
  on public.resa_parent_care_ai_responses(responder_admin_id);

create index if not exists resa_parent_care_ai_responses_response_message_idx
  on public.resa_parent_care_ai_responses(response_message_id);

alter table public.resa_parent_care_ai_responses enable row level security;
revoke all on table public.resa_parent_care_ai_responses from public, anon, authenticated;
grant all on table public.resa_parent_care_ai_responses to service_role;

comment on table public.resa_parent_care_ai_responses is
  'Service-only audit and idempotency ledger for explicitly enabled, local-FAQ RESA parent Customer Care replies.';

create or replace function public.resa_claim_parent_care_ai_response(
  p_school_id uuid,
  p_conversation_id uuid,
  p_source_message_id uuid,
  p_parent_user_id uuid,
  p_responder_admin_id uuid,
  p_response_topic text default 'general'
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_recent_count integer := 0;
  v_existing_status text;
begin
  -- Serialize claims per parent to enforce a persistent rate limit across Edge isolates.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_parent_user_id::text, 0)
  );

  select r.status into v_existing_status
  from public.resa_parent_care_ai_responses r
  where r.source_message_id = p_source_message_id;

  if v_existing_status in ('processing','sent','escalated') then
    return false;
  end if;

  select count(*)::integer into v_recent_count
  from public.resa_parent_care_ai_responses r
  where r.parent_user_id = p_parent_user_id
    and r.created_at >= now() - interval '10 minutes'
    and r.status in ('processing','sent','escalated');

  if v_recent_count >= 10 then
    return false;
  end if;

  insert into public.resa_parent_care_ai_responses as current_response (
    school_id, conversation_id, source_message_id, parent_user_id,
    responder_admin_id, response_topic, status, created_at
  ) values (
    p_school_id, p_conversation_id, p_source_message_id, p_parent_user_id,
    p_responder_admin_id, left(coalesce(p_response_topic,'general'),40), 'processing', now()
  )
  on conflict (source_message_id) do update
    set status = 'processing',
        response_topic = excluded.response_topic,
        created_at = now(),
        completed_at = null
    where current_response.status = 'failed';

  return found;
end;
$function$;

revoke all on function public.resa_claim_parent_care_ai_response(uuid,uuid,uuid,uuid,uuid,text)
  from public, anon, authenticated;
grant execute on function public.resa_claim_parent_care_ai_response(uuid,uuid,uuid,uuid,uuid,text)
  to service_role;
