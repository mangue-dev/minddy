-- MIN-1081: server-only tables keep no client grant.
--
-- A public table with row level security and no policy is reserved to the
-- service role: `anon` and `authenticated` read and write nothing through the
-- API. Recent tables revoke their client grants when created (`issue_commits`,
-- `share_guests`). 33 older ones (AI usage, feedback boards, forge relay, OAuth, Stripe events, MFA
-- recovery codes...) still carried the default `GRANT ALL` to `anon` and
-- `authenticated`, so RLS was their only barrier, and TRUNCATE, which RLS
-- does not filter, stayed granted.
--
-- No browser or user-scoped server client reads these tables: every reader
-- goes through the service role. The only invoker code that touches one is a
-- trigger on `feedback_posts` itself, and a `security_invoker` view no client
-- may select.
--
-- The Supabase advisor `rls_enabled_no_policy` stays: it is informational and
-- describes the intended state of these tables (docs/security-model.md).
-- This migration revokes the grants on every such table, so a deployment that
-- drifted from the expected schema is closed the same way.

DO $migration$
DECLARE target record;
BEGIN
  FOR target IN
    SELECT c.relname
    FROM pg_catalog.pg_class c
    JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p') AND c.relrowsecurity
      AND NOT EXISTS (SELECT 1 FROM pg_catalog.pg_policy p WHERE p.polrelid = c.oid)
  LOOP
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated',
      target.relname);
  END LOOP;
END
$migration$;
