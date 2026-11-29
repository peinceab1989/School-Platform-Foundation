-- Child collection release history is never a public website resource.
-- Signed-in school staff retain the existing RLS-scoped read path.
-- The authenticated INSERT policy remains available to trusted SECURITY DEFINER
-- release RPCs; authenticated clients do not receive direct INSERT privileges.
REVOKE ALL ON TABLE public.child_collection_releases FROM anon;
