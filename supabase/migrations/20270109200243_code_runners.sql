-- MIN-1212: run the code agent on any machine of the account, and choose the
-- machine that runs a conversation.
--
-- A machine is either a desktop installation (as in MIN-1200) or a runner: the
-- same engine without a window, installed as a service on a Mac mini, a VPS
-- or an old computer, signed in to its CLIs by the person themself.
--
-- `code_devices` now keeps every machine of an account, online or not:
-- closing the desktop app stamps `offline_at` instead of deleting the row,
-- and only removing the machine deletes it. Each machine has a kind, a
-- platform, a name (sealed under the user key, like other user content), an
-- icon from a closed list, the version it runs, how much of each CLI's plan
-- it used (percentages and reset times, never an amount), the projects whose
-- repository is ready on it, and whether it clones the others itself.
--
-- A runner proves who it is with a machine token (`mdr_…`), stored here as a
-- SHA-256 digest only, revocable, and valid on the runner's own routes only.
-- It gets the token by exchanging a short pairing code the person created in
-- minddy, valid 15 minutes and once. Both tables are read and written through
-- the API only (service role).
--
-- A conversation started from another device is created there with the chosen
-- machine's id; a `start` command asks that machine to start it. An `update`
-- command asks a runner to install its latest version, so it names no session.
--
-- Additive only: the previous release reads none of the new columns, never
-- sends the new command kinds, and the rows it deletes on close are still
-- deleted by it.

BEGIN;

ALTER TABLE public.code_devices
  ADD COLUMN kind text NOT NULL DEFAULT 'desktop' CHECK (kind IN ('desktop', 'runner')),
  ADD COLUMN platform text CHECK (platform IN ('darwin', 'linux', 'win32')),
  -- Sealed under the owner's user key when the instance has a key provider.
  ADD COLUMN name text CHECK (char_length(name) <= 2000),
  ADD COLUMN icon text CHECK (icon IN ('laptop', 'desktop', 'mac_mini', 'server', 'tower', 'raspberry')),
  ADD COLUMN version text CHECK (char_length(version) <= 50),
  -- Per CLI id: the share of each window used and when it resets.
  ADD COLUMN usage jsonb
    CHECK (usage IS NULL OR (pg_catalog.jsonb_typeof(usage) = 'object' AND pg_catalog.octet_length(usage::text) <= 20000)),
  -- The projects whose repository is ready on the machine.
  ADD COLUMN repo_projects uuid[] NOT NULL DEFAULT '{}' CHECK (pg_catalog.cardinality(repo_projects) <= 500),
  -- The machine clones a project's repository itself when it has none.
  ADD COLUMN clones boolean NOT NULL DEFAULT false,
  ADD COLUMN offline_at timestamptz;

CREATE TABLE public.code_runner_pairings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- SHA-256 of the pairing code, hex.
  code_hash text NOT NULL UNIQUE CHECK (code_hash ~ '^[0-9a-f]{64}$'),
  -- The machine the code creates, known in advance so the page can watch it come online.
  device_id uuid NOT NULL UNIQUE,
  -- Sealed under the owner's user key, like the machine's own name.
  name text CHECK (char_length(name) <= 2000),
  icon text CHECK (icon IN ('laptop', 'desktop', 'mac_mini', 'server', 'tower', 'raspberry')),
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX code_runner_pairings_user_idx ON public.code_runner_pairings (user_id, created_at);
CREATE INDEX code_runner_pairings_expires_idx ON public.code_runner_pairings (expires_at);

CREATE TABLE public.code_runner_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_id uuid NOT NULL,
  -- SHA-256 of the machine token, hex. The token itself is shown to the runner once.
  token_hash text NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
CREATE INDEX code_runner_credentials_device_idx ON public.code_runner_credentials (user_id, device_id);

ALTER TABLE public.code_runner_pairings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.code_runner_pairings FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.code_runner_pairings TO service_role;

ALTER TABLE public.code_runner_credentials ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.code_runner_credentials FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.code_runner_credentials TO service_role;

-- A command to start a conversation on another machine, and one that asks a
-- runner to update itself, which belongs to no conversation.
ALTER TABLE public.code_session_commands
  ALTER COLUMN session_id DROP NOT NULL,
  DROP CONSTRAINT code_session_commands_kind_check,
  ADD CONSTRAINT code_session_commands_kind_check
    CHECK (kind IN ('send', 'interrupt', 'respond', 'start', 'update')),
  ADD CONSTRAINT code_session_commands_session_check
    CHECK ((kind = 'update') = (session_id IS NULL));

-- The owner's devices refetch on a machine that came online, left, or changed
-- what it declares or how it is named. The heartbeat of a machine already
-- online that changed nothing stays silent.
CREATE OR REPLACE FUNCTION public.broadcast_code_device() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_row public.code_devices%ROWTYPE := COALESCE(NEW, OLD);
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.clis IS NOT DISTINCT FROM NEW.clis
    AND OLD.capabilities IS NOT DISTINCT FROM NEW.capabilities
    AND OLD.name IS NOT DISTINCT FROM NEW.name
    AND OLD.icon IS NOT DISTINCT FROM NEW.icon
    AND OLD.version IS NOT DISTINCT FROM NEW.version
    AND OLD.repo_projects IS NOT DISTINCT FROM NEW.repo_projects
    AND OLD.offline_at IS NOT DISTINCT FROM NEW.offline_at
    AND NEW.seen_at < OLD.seen_at + interval '150 seconds' THEN
    RETURN NULL;
  END IF;
  PERFORM realtime.send(pg_catalog.jsonb_build_object(
    'operation', TG_OP, 'table', TG_TABLE_NAME, 'schema', 'public',
    'record', pg_catalog.jsonb_build_object('id', v_row.id, 'user_id', v_row.user_id),
    'old_record', NULL
  ), TG_OP, 'user:' || v_row.user_id, true);
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;

COMMIT;
