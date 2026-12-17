-- MIN-1200: drive a code agent conversation from any device of its owner while
-- the computer that runs it is on.
--
-- The CLI keeps running on the computer that started the session. Another
-- device of the same account sends it commands through the API: they are
-- stored here, broadcast to the owner's private topic, claimed by that
-- computer's desktop app and reported done or failed.
--
-- `code_devices` says which desktop installations of an account are online
-- (a heartbeat every minute) and what their CLIs declare (models, reasoning
-- levels, permission modes), so the other devices know whether a session can
-- be driven and can show its model picker. A device id is per installation,
-- not per account: two accounts on one computer have one row each.
--
-- Both tables are read and written through the API only (service role). A
-- command's payload (the message, the answer) is sealed under the project key
-- like the session's events; the broadcasts carry identifiers only.
--
-- Additive only: the previous release never reads these tables.

BEGIN;

CREATE TABLE public.code_devices (
  id uuid NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- The CLIs installed and not signed out on this device.
  clis text[] NOT NULL DEFAULT '{}'
    CHECK (clis <@ ARRAY['claude', 'codex', 'opencode']::text[]),
  -- What each of those CLIs declares, by CLI id: model ids and labels,
  -- reasoning levels, permission modes. No path, no secret, no user content.
  capabilities jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (pg_catalog.jsonb_typeof(capabilities) = 'object' AND pg_catalog.octet_length(capabilities::text) <= 500000),
  seen_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);
CREATE INDEX code_devices_seen_idx ON public.code_devices (seen_at);

CREATE TABLE public.code_session_commands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.code_sessions(id) ON DELETE CASCADE,
  -- The session's owner, who sent it, and the device that runs the session.
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('send', 'interrupt', 'respond')),
  -- The command without its kind, as JSON text, sealed when encryption is on.
  payload text NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'taken', 'done', 'failed')),
  -- Why a command failed: a short code the sender shows (`cli_missing`, `no_repo`…).
  reason text CHECK (char_length(reason) <= 50),
  created_at timestamptz NOT NULL DEFAULT now(),
  taken_at timestamptz,
  finished_at timestamptz
);
CREATE INDEX code_session_commands_inbox_idx ON public.code_session_commands (user_id, device_id, created_at)
  WHERE status = 'pending';
CREATE INDEX code_session_commands_session_idx ON public.code_session_commands (session_id);
CREATE INDEX code_session_commands_created_idx ON public.code_session_commands (created_at);

ALTER TABLE public.code_devices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.code_devices FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.code_devices TO service_role;

ALTER TABLE public.code_session_commands ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.code_session_commands FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.code_session_commands TO service_role;

-- The owner's devices refetch through the API on these broadcasts: a device
-- that came online, left, or changed what its CLIs declare. The heartbeat of a
-- device already online says nothing new and stays silent.
CREATE FUNCTION public.broadcast_code_device() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_row public.code_devices%ROWTYPE := COALESCE(NEW, OLD);
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.clis IS NOT DISTINCT FROM NEW.clis
    AND OLD.capabilities IS NOT DISTINCT FROM NEW.capabilities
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
REVOKE ALL ON FUNCTION public.broadcast_code_device() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER code_devices_broadcast
  AFTER INSERT OR DELETE OR UPDATE ON public.code_devices
  FOR EACH ROW EXECUTE FUNCTION public.broadcast_code_device();

-- A new command wakes the owner's desktop app, which claims it.
CREATE FUNCTION public.broadcast_code_session_command() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM realtime.send(pg_catalog.jsonb_build_object(
    'operation', TG_OP, 'table', TG_TABLE_NAME, 'schema', 'public',
    'record', pg_catalog.jsonb_build_object(
      'id', NEW.id, 'session_id', NEW.session_id, 'user_id', NEW.user_id, 'device_id', NEW.device_id
    ),
    'old_record', NULL
  ), TG_OP, 'user:' || NEW.user_id, true);
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.broadcast_code_session_command() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER code_session_commands_broadcast
  AFTER INSERT ON public.code_session_commands
  FOR EACH ROW EXECUTE FUNCTION public.broadcast_code_session_command();

COMMIT;
