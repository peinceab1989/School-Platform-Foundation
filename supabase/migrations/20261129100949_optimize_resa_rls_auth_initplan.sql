-- Optimise per-row auth.uid() evaluation in the 13 policies identified by
-- Supabase's auth_rls_initplan advisor. Policy semantics and role scope are preserved.
DO $migration$
DECLARE
  policy_row record;
  policy_roles text;
  updated_count integer := 0;
  updated_qual text;
  updated_check text;
  create_sql text;
BEGIN
  FOR policy_row IN
    SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
    FROM pg_policies
    WHERE schemaname = 'public'
      AND (tablename, policyname) IN (
        ('resa_chat_conversations', 'group members read conversations'),
        ('resa_chat_conversations', 'group members update conversation activity'),
        ('resa_chat_messages', 'participants and admins read chat messages'),
        ('resa_chat_messages', 'group members read messages'),
        ('resa_chat_messages', 'participants send messages when chat enabled'),
        ('resa_chat_messages', 'group members send messages'),
        ('resa_chat_conversations', 'participants update last message time'),
        ('resa_chat_message_reads', 'chat participants read conversation receipts'),
        ('resa_chat_message_reads', 'chat users mark own messages read'),
        ('child_collection_authorizations', 'collection_authorizations_parent_request'),
        ('parent_official_access_requests', 'parent_official_requests_parent_submit'),
        ('parent_attendance_notification_preferences', 'parents manage own attendance notification preferences'),
        ('school_staff_schedule_exceptions', 'Staff read own schedule exceptions')
      )
  LOOP
    policy_roles := (
      SELECT string_agg(quote_ident(role_name::text), ', ')
      FROM unnest(policy_row.roles) AS role_name
    );
    updated_qual := CASE
      WHEN policy_row.qual IS NULL THEN NULL
      ELSE replace(policy_row.qual, 'auth.uid()', '(select auth.uid())')
    END;
    updated_check := CASE
      WHEN policy_row.with_check IS NULL THEN NULL
      ELSE replace(policy_row.with_check, 'auth.uid()', '(select auth.uid())')
    END;

    EXECUTE format(
      'DROP POLICY %I ON %I.%I',
      policy_row.policyname, policy_row.schemaname, policy_row.tablename
    );

    create_sql := format(
      'CREATE POLICY %I ON %I.%I AS %s FOR %s TO %s%s%s',
      policy_row.policyname,
      policy_row.schemaname,
      policy_row.tablename,
      policy_row.permissive,
      policy_row.cmd,
      policy_roles,
      CASE WHEN updated_qual IS NULL THEN '' ELSE format(' USING (%s)', updated_qual) END,
      CASE WHEN updated_check IS NULL THEN '' ELSE format(' WITH CHECK (%s)', updated_check) END
    );
    EXECUTE create_sql;
    updated_count := updated_count + 1;
  END LOOP;

  IF updated_count <> 13 THEN
    RAISE EXCEPTION 'Expected to optimise 13 RESA RLS policies, updated %', updated_count;
  END IF;
END
$migration$;