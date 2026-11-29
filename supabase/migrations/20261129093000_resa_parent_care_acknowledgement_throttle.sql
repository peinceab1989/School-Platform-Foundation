-- Reduce repeated automated receipts during rapid parent replies.
-- This is additive and does not modify parent messages or attendance records.
create or replace function public.resa_acknowledge_parent_attendance_care_reply()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_conversation public.resa_chat_conversations%rowtype;
  v_admin_user_id uuid;
  v_is_active_parent boolean := false;
  v_ai_enabled boolean := false;
  v_ai_assistant_enabled boolean := false;
  v_ai_capabilities jsonb := '[]'::jsonb;
begin
  select c.* into v_conversation
  from public.resa_chat_conversations c
  where c.id = new.conversation_id
    and c.school_id = new.school_id
    and c.conversation_type = 'admin_support'
    and c.customer_care_duty = 'attendance';

  if not found then
    return new;
  end if;

  select coalesce(nmc.is_enabled, false),
         coalesce((nmc.settings #>> '{ai_governance,assistant_enabled}')::boolean, true),
         coalesce(nmc.settings #> '{ai_governance,capabilities}', '[]'::jsonb)
    into v_ai_enabled, v_ai_assistant_enabled, v_ai_capabilities
  from public.nexus_module_controls nmc
  where nmc.module_key = 'resa_ai_platform';

  if not coalesce(v_ai_enabled, false)
     or not coalesce(v_ai_assistant_enabled, false)
     or not coalesce(v_ai_capabilities @> '["parent_customer_care"]'::jsonb, false) then
    return new;
  end if;

  -- Only acknowledge verified, active parent accounts; administrator replies do not recurse.
  select exists (
    select 1
    from public.school_memberships sm
    join public.parent_portal_accounts ppa
      on ppa.school_id = sm.school_id
     and ppa.user_id = sm.user_id
     and ppa.is_active = true
    join public.parent_student_portal_access pspa
      on pspa.school_id = ppa.school_id
     and pspa.parent_guardian_id = ppa.parent_guardian_id
     and pspa.is_active = true
    where sm.school_id = new.school_id
      and sm.user_id = new.sender_id
      and sm.role = 'parent'::public.school_role
      and sm.status = 'active'::public.membership_status
  ) into v_is_active_parent;

  if not v_is_active_parent then
    return new;
  end if;

  if v_conversation.participant_one = new.sender_id then
    v_admin_user_id := v_conversation.participant_two;
  elsif v_conversation.participant_two = new.sender_id then
    v_admin_user_id := v_conversation.participant_one;
  else
    return new;
  end if;

  if not exists (
    select 1 from public.school_memberships sm
    where sm.school_id = new.school_id
      and sm.user_id = v_admin_user_id
      and sm.role = 'admin'::public.school_role
      and sm.status = 'active'::public.membership_status
  ) then
    return new;
  end if;

  -- Avoid repeatedly posting the same automated receipt if a parent sends several
  -- messages in quick succession. The parent messages remain visible to staff.
  if exists (
    select 1
    from public.resa_chat_messages prior
    where prior.conversation_id = new.conversation_id
      and prior.sender_id = v_admin_user_id
      and prior.body like 'Automated RESA acknowledgement:%'
      and prior.created_at >= now() - interval '10 minutes'
  ) then
    return new;
  end if;

  insert into public.resa_chat_messages (conversation_id, school_id, sender_id, body)
  values (
    new.conversation_id,
    new.school_id,
    v_admin_user_id,
    'Automated RESA acknowledgement: Thank you for contacting the school. Your message has been received and is visible to the administration team for follow-up. This acknowledgement does not change attendance records or confirm that an absence has been excused.'
  );

  update public.resa_chat_conversations
    set last_message_at = now()
  where id = new.conversation_id and school_id = new.school_id;

  return new;
end;
$function$;

revoke all on function public.resa_acknowledge_parent_attendance_care_reply() from public, anon, authenticated;
