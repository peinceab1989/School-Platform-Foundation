-- Public views cannot be truncated, but their legacy trigger/reference
-- grants are unnecessary and INSTEAD OF trigger creation is not a browser task.
do $$
declare
  v_view record;
begin
  for v_view in
    select n.nspname, c.relname
    from pg_class as c
    join pg_namespace as n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'v'
  loop
    execute format(
      'revoke truncate, trigger, references on table %I.%I from anon, authenticated',
      v_view.nspname,
      v_view.relname
    );
  end loop;
end;
$$;

-- These tables are deliberately service-role-only: their RLS policies deny
-- direct browser access. Remove unnecessary direct grants as well.
revoke all on table
  public.admission_application_rate_events,
  public.external_candidate_registration_events,
  public.resa_parent_care_ai_responses,
  public.resa_passkey_attendance_auth_uses,
  public.school_admission_payment_method_audit,
  public.school_admission_payment_methods,
  public.school_payment_gateway_audit,
  public.school_payment_gateway_proprietors,
  public.school_payment_gateway_secret_refs,
  public.school_payment_webhook_events
from anon, authenticated;
