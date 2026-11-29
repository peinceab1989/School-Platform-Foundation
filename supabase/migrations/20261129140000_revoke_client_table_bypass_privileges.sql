-- Client roles must never be able to bypass row-level security with TRUNCATE
-- or alter table behaviour with trigger creation. REFERENCES is not required by
-- the browser client either. Keep SELECT/INSERT/UPDATE/DELETE governed by RLS.
do $$
declare
  v_table record;
begin
  for v_table in
    select n.nspname, c.relname
    from pg_class as c
    join pg_namespace as n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'p')
  loop
    execute format(
      'revoke truncate, trigger, references on table %I.%I from anon, authenticated',
      v_table.nspname,
      v_table.relname
    );
  end loop;
end;
$$;

-- Prevent the same unsafe privileges from silently returning on newly created
-- tables, regardless of whether Supabase migrations run as postgres or
-- supabase_admin.
alter default privileges for role postgres in schema public
  revoke truncate, trigger, references on tables from anon, authenticated;

alter default privileges for role supabase_admin in schema public
  revoke truncate, trigger, references on tables from anon, authenticated;
