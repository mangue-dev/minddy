-- Demo forge (MIN-1094): the state of each repository of a demo connection.
--
-- A demo connection is a `git_connections` row with `source = 'demo'`: it has
-- no token, and its pull requests live here instead of on a forge. One row
-- holds the whole document of one repository (pull requests, files, checks,
-- reviews, threads), sealed under the connection owner's key. The server
-- alone reads and writes it, with the service role, and only on deployments
-- where the demo forge is enabled (never in production).
--
-- Deleting the connection, or the account, deletes its rows.
BEGIN;

CREATE TABLE public.demo_forge_repositories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id uuid NOT NULL REFERENCES public.git_connections(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  external_repo_id text NOT NULL,
  encrypted_content text NOT NULL,
  encryption_version integer NOT NULL,
  -- Optimistic concurrency: a write saves only if the revision it read is
  -- still the current one.
  revision integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT demo_forge_repositories_unique UNIQUE (connection_id, external_repo_id)
);
CREATE INDEX demo_forge_repositories_user_idx ON public.demo_forge_repositories (user_id);

ALTER TABLE public.demo_forge_repositories ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.demo_forge_repositories FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.demo_forge_repositories TO service_role;

-- A GitLab connection must carry its OAuth grant sealed once forge tokens are
-- encrypted. A demo GitLab connection has no grant at all, so the guard skips
-- it. The live definition is rewritten in place, like the writer-fence
-- migration does, so every earlier change to the function is kept.
DO $migration$
DECLARE definition text; rewritten text;
BEGIN
  SELECT pg_catalog.pg_get_functiondef(
    'public.guard_forge_oauth_token_content()'::pg_catalog.regprocedure) INTO STRICT definition;
  rewritten := pg_catalog.replace(definition,
    'NEW.provider=''gitlab'' OR',
    '(NEW.provider=''gitlab'' AND NEW.source IS DISTINCT FROM ''demo'') OR');
  IF rewritten = definition THEN
    RAISE EXCEPTION 'Cannot exempt demo connections from the OAuth token guard';
  END IF;
  EXECUTE rewritten;
END;
$migration$;

COMMIT;
