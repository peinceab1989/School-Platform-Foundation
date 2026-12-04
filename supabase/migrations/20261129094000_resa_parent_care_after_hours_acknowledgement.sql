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
  v_customer_care_enabled boolean := false;
  v_channel_allowed boolean := false;
  v_channel_policy jsonb := '{}'::jsonb;
  v_ai_enabled boolean := false;
  v_ai_assistant_enabled boolean := false;
  v_ai_capabilities jsonb := '[]'::jsonb;
  v_message text;
  v_original_jwt_sub text;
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

  select coalesce(cs.chat_enabled, false), coalesce(cs.customer_care_enabled, false), coalesce(cs.channel_policy, '{}'::jsonb)
    into v_chat_enabled, v_customer_care_enabled, v_channel_policy
  from public.resa_chat_settings cs
  where cs.school_id = new.school_id;

  if not coalesce(v_chat_enabled, false) or not coalesce(v_customer_care_enabled, false) then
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
  -- Resolve the administrator assigned to the attendance Customer Care duty.
  v_admin_user_id := private.resa_resolve_customer_care_admin(new.school_id, 'attendance');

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
    -- The existing Customer Care guard requires a parent-originated thread addressed
    -- to an assigned administrator. This trusted trigger creates it on behalf of the
    -- verified parent, then restores the caller's JWT subject immediately.
    v_original_jwt_sub := current_setting('request.jwt.claim.sub', true);
    perform set_config('request.jwt.claim.sub', v_parent_user_id::text, true);

    insert into public.resa_chat_conversations (
      school_id, created_by, participant_one, participant_two,
      conversation_type, subject, customer_care_duty, last_message_at
    ) values (
      new.school_id, v_parent_user_id, v_parent_user_id, v_admin_user_id,
      'admin_support', 'Attendance and parent care', 'attendance', now()
    )
    returning id into v_conversation_id;

    perform set_config('request.jwt.claim.sub', coalesce(v_original_jwt_sub, ''), true);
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
  v_chat_enabled boolean := false;
  v_customer_care_enabled boolean := false;
  v_channel_allowed boolean := false;
  v_channel_policy jsonb := '{}'::jsonb;
  v_availability_enabled boolean := false;
  v_availability_days integer[] := array[1,2,3,4,5];
  v_availability_start time := time '08:00';
  v_availability_end time := time '16:00';
  v_timezone text := 'Africa/Lagos';
  v_local_now timestamp;
  v_local_day integer;
  v_after_hours boolean := false;
  v_hours_label text := '';
  v_reply text;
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

  select coalesce(cs.chat_enabled, false),
         coalesce(cs.customer_care_enabled, false),
         coalesce(cs.channel_policy, '{}'::jsonb)
    into v_chat_enabled, v_customer_care_enabled, v_channel_policy
  from public.resa_chat_settings cs
  where cs.school_id = new.school_id;

  v_channel_allowed := coalesce(v_channel_policy ->> 'customer_care', 'true') = 'true';
  if not coalesce(v_chat_enabled, false)
     or not coalesce(v_customer_care_enabled, false)
     or not coalesce(v_channel_allowed, false) then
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

  select coalesce(s.availability_enabled, false),
         coalesce(s.availability_days, array[1,2,3,4,5]),
         coalesce(s.availability_start, time '08:00'),
         coalesce(s.availability_end, time '16:00'),
         coalesce(nullif(s.timezone, ''), 'Africa/Lagos')
    into v_availability_enabled, v_availability_days,
         v_availability_start, v_availability_end, v_timezone
  from public.resa_customer_care_settings s
  where s.school_id = new.school_id;

  if coalesce(v_availability_enabled, false) then
    if not exists (select 1 from pg_catalog.pg_timezone_names tz where tz.name = v_timezone) then
      v_timezone := 'Africa/Lagos';
    end if;
    v_local_now := now() at time zone v_timezone;
    v_local_day := extract(isodow from v_local_now)::integer;
    v_after_hours := not (v_local_day = any(coalesce(v_availability_days, array[]::integer[])))
      or v_local_now::time < v_availability_start
      or v_local_now::time >= v_availability_end;

    select string_agg(
      case day_number
        when 1 then 'Monday' when 2 then 'Tuesday' when 3 then 'Wednesday'
        when 4 then 'Thursday' when 5 then 'Friday' when 6 then 'Saturday'
        when 7 then 'Sunday' end,
      ', ' order by day_number
    ) into v_hours_label
    from unnest(v_availability_days) as day_number;

    v_hours_label := coalesce(v_hours_label, 'the published service days')
      || ' ' || to_char(v_availability_start, 'HH12:MI AM')
      || '–' || to_char(v_availability_end, 'HH12:MI AM')
      || ' (' || v_timezone || ')';
  end if;

  if v_after_hours then
    v_reply := 'Automated RESA acknowledgement: Thank you for contacting the school. Our Customer Care team is currently outside its published service hours. Your message has been received in the attendance-support conversation and is available to the assigned school administrator for follow-up during the next service period. Published hours: '
      || v_hours_label
      || '. This automated reply does not excuse an absence or change attendance records.';
  elsif coalesce(v_availability_enabled, false) then
    v_reply := 'Automated RESA acknowledgement: Thank you for contacting the school. Your message has been received in the attendance-support conversation and is visible to the assigned school administrator. Customer Care hours: '
      || v_hours_label
      || '. This acknowledgement does not excuse an absence or change attendance records.';
  else
    v_reply := 'Automated RESA acknowledgement: Thank you for contacting the school. Your message has been received in the attendance-support conversation and is visible to the assigned school administrator for follow-up. This acknowledgement does not excuse an absence or change attendance records.';
  end if;

  insert into public.resa_chat_messages (conversation_id, school_id, sender_id, body)
  values (new.conversation_id, new.school_id, v_admin_user_id, v_reply);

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

