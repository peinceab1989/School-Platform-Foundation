-- RESA AI parent-care bridge: connect verified absence alerts to the existing two-way Customer Care inbox.
-- Additive only. Existing notification rows and chat history are preserved.
alter table public.biometric_parent_notifications
  add column if not exists conversation_id uuid
    references public.resa_chat_conversations(id) on delete set null;

create index if not exists biometric_parent_notifications_conversation_idx
  on public.biometric_parent_notifications(conversation_id)
  where conversation_id is not null;

create or replace function public.resa_route_absence_alert_to_parent_care()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_parent_user_id uuid;
  v_admin_user_id uuid;
  v_conversation_id uuid;
  v_chat_enabled boolean := false;
  v_channel_allowed boolean := false;
  v_channel_policy jsonb := '{}'::jsonb;
  v_ai_enabled boolean := false;
  v_ai_assistant_enabled boolean := false;
  v_ai_capabilities jsonb := '[]'::jsonb;
  v_message text;
begin
  -- Only route checkpoint absence alerts. Arrival/departure notifications remain unchanged.
  if new.attendance_checkpoint_alert_id is null
     or coalesce(new.notification_type, '') <> 'Student absence' then
    return new;
  end if;

  -- The school must explicitly enable absence alerts and the existing Customer Care channel.
  if not exists (
    select 1 from public.school_settings ss
    where ss.school_id = new.school_id
      and ss.notify_parents_on_student_absence = true
  ) then
    return new;
  end if;

  select coalesce(cs.chat_enabled, false), coalesce(cs.channel_policy, '{}'::jsonb)
    into v_chat_enabled, v_channel_policy
  from public.resa_chat_settings cs
  where cs.school_id = new.school_id;

  if not coalesce(v_chat_enabled, false) then
    return new;
  end if;

  -- This trigger runs without a caller JWT. Read only the administrator-controlled
  -- channel switch directly instead of calling the auth.uid()-dependent invoker helper.
  v_channel_allowed := coalesce(v_channel_policy ->> 'customer_care', 'true') = 'true';
  if not coalesce(v_channel_allowed, false) then
    return new;
  end if;

  -- Engine Room is an additional gate; absence chat stays off until the owner enables it.
  select coalesce(nmc.is_enabled, false),
         coalesce((nmc.settings #>> '{ai_governance,assistant_enabled}')::boolean, true),
         coalesce(nmc.settings #> '{ai_governance,capabilities}', '[]'::jsonb)
    into v_ai_enabled, v_ai_assistant_enabled, v_ai_capabilities
  from public.nexus_module_controls nmc
  where nmc.module_key = 'resa_ai_platform';

  if not coalesce(v_ai_enabled, false)
     or not coalesce(v_ai_assistant_enabled, false)
     or not coalesce(v_ai_capabilities @> '["parent_customer_care","attendance_parent_follow_up"]'::jsonb, false) then
    return new;
  end if;

  -- Resolve the exact linked guardian, their active portal account, and matching parent membership.
  select ppa.user_id
    into v_parent_user_id
  from public.parent_student_portal_access pspa
  join public.parents_guardians pg
    on pg.id = pspa.parent_guardian_id
   and pg.school_id = pspa.school_id
   and pg.portal_enabled = true
  join public.parent_portal_accounts ppa
    on ppa.parent_guardian_id = pg.id
   and ppa.school_id = pg.school_id
   and ppa.is_active = true
  join public.people pp
    on pp.id = pg.person_id
   and pp.school_id = pg.school_id
   and pp.user_id = ppa.user_id
  join public.school_memberships sm
    on sm.school_id = ppa.school_id
   and sm.user_id = ppa.user_id
   and sm.role = 'parent'::public.school_role
   and sm.status = 'active'::public.membership_status
  where pspa.school_id = new.school_id
    and pspa.student_id = new.student_id
    and pspa.parent_guardian_id = new.parent_guardian_id
    and pspa.is_active = true
  limit 1;

  if v_parent_user_id is null then
    return new;
  end if;

  -- Select an active administrator who can own the Customer Care conversation.
  select sm.user_id
    into v_admin_user_id
  from public.school_memberships sm
  where sm.school_id = new.school_id
    and sm.role = 'admin'::public.school_role
    and sm.status = 'active'::public.membership_status
  order by sm.created_at
  limit 1;

  if v_admin_user_id is null or v_admin_user_id = v_parent_user_id then
    return new;
  end if;

  -- Reuse the existing attendance Customer Care thread for this parent/admin pair.
  select c.id
    into v_conversation_id
  from public.resa_chat_conversations c
  where c.school_id = new.school_id
    and c.conversation_type = 'admin_support'
    and c.customer_care_duty = 'attendance'
    and (
      (c.participant_one = v_admin_user_id and c.participant_two = v_parent_user_id)
      or (c.participant_one = v_parent_user_id and c.participant_two = v_admin_user_id)
    )
  order by c.last_message_at desc
  limit 1;

  if v_conversation_id is null then
    insert into public.resa_chat_conversations (
      school_id, created_by, participant_one, participant_two,
      conversation_type, subject, customer_care_duty, last_message_at
    ) values (
      new.school_id, v_admin_user_id, v_admin_user_id, v_parent_user_id,
      'admin_support', 'Attendance and parent care', 'attendance', now()
    )
    returning id into v_conversation_id;
  end if;

  v_message := coalesce(new.message, 'RESA is checking on your child''s attendance.')
    || E'\n\nPlease reply in this RESA Chat conversation to let the school know how your child is doing. Your reply will be received by the school administration.';

  insert into public.resa_chat_messages (conversation_id, school_id, sender_id, body)
  values (v_conversation_id, new.school_id, v_admin_user_id, left(v_message, 5000));

  update public.resa_chat_conversations
    set last_message_at = now()
  where id = v_conversation_id and school_id = new.school_id;

  update public.biometric_parent_notifications
    set conversation_id = v_conversation_id
  where id = new.id;

  return new;
end;
$function$;

revoke all on function public.resa_route_absence_alert_to_parent_care() from public, anon, authenticated;
drop trigger if exists resa_absence_alert_parent_care_route on public.biometric_parent_notifications;
create trigger resa_absence_alert_parent_care_route
after insert on public.biometric_parent_notifications
for each row execute function public.resa_route_absence_alert_to_parent_care();

comment on column public.biometric_parent_notifications.conversation_id is
  'Optional linked two-way RESA attendance Customer Care conversation. Null when routing is disabled or no verified parent account exists.';


-- Give parents an immediate, transparent receipt when they reply in an attendance-care thread.
-- The reply remains visible to the administrator; this acknowledgement never edits attendance.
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
drop trigger if exists resa_parent_attendance_care_auto_ack on public.resa_chat_messages;
create trigger resa_parent_attendance_care_auto_ack
after insert on public.resa_chat_messages
for each row execute function public.resa_acknowledge_parent_attendance_care_reply();
