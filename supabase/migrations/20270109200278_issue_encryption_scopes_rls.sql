-- `issue_encryption_scopes` was the only table of `public` without row level
-- security. `anon` and `authenticated` hold no privilege on it, so nothing was
-- exposed; this adds the second barrier, in case a later GRANT opens it.
-- No policy: only the owner, through the SECURITY DEFINER encryption guards,
-- and `service_role` use the table, and both bypass row level security.
BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE public.issue_encryption_scopes ENABLE ROW LEVEL SECURITY;
COMMIT;
