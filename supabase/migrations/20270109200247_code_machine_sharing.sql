-- MIN-1215: share a runner with the team of chosen projects.
--
-- A runner's owner chooses the projects whose members may run code agent
-- conversations on it: none until they do. A member who can write in one of
-- those projects starts a conversation there on that machine and drives it;
-- they never browse or link its folders, rename, update or remove it, and use
-- it in no other project.
--
-- A conversation now names two people. `user_id` stays the person who started
-- it and drives it; `device_user_id` is the owner of the machine that runs it,
-- whose runner claims its commands and writes its events. On every row before
-- this release, and on every insert of the previous release, both are the
-- same: a trigger fills `device_user_id` from `user_id` when an insert leaves
-- it out.
--
-- A command's `user_id` is the owner of the machine that claims it, as it
-- always was; `sender_id` is the person who sent it and reads how it went,
-- filled from `user_id` when an insert leaves it out.
--
-- `code_device_shares` holds the projects each runner is shared with. It is
-- read and written through the API only (service role). A share change, and
-- any change of a shared machine that its owner's devices hear, is also
-- broadcast to the project's topic, so its members refetch the machines they
-- may use. The record carries identifiers only.
--
-- Additive only: the previous release reads none of the new columns, its
-- inserts are completed by the triggers, and it never reads the new table.

BEGIN;

ALTER TABLE public.code_sessions ADD COLUMN device_user_id uuid;
UPDATE public.code_sessions SET device_user_id = user_id WHERE device_user_id IS NULL;

CREATE FUNCTION public.code_sessions_fill_device_user() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW.device_user_id := COALESCE(NEW.device_user_id, NEW.user_id);
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.code_sessions_fill_device_user() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER code_sessions_fill_device_user
  BEFORE INSERT ON public.code_sessions
  FOR EACH ROW EXECUTE FUNCTION public.code_sessions_fill_device_user();

-- No foreign key: like `device_id`, it names a machine, and a conversation
-- outlives the account of the machine it ran on.
ALTER TABLE public.code_sessions ALTER COLUMN device_user_id SET NOT NULL;
CREATE INDEX code_sessions_machine_idx ON public.code_sessions (device_user_id, device_id)
  WHERE status IN ('running', 'waiting_input');

ALTER TABLE public.code_session_commands ADD COLUMN sender_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
UPDATE public.code_session_commands SET sender_id = user_id WHERE sender_id IS NULL;

CREATE FUNCTION public.code_session_commands_fill_sender() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW.sender_id := COALESCE(NEW.sender_id, NEW.user_id);
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.code_session_commands_fill_sender() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER code_session_commands_fill_sender
  BEFORE INSERT ON public.code_session_commands
  FOR EACH ROW EXECUTE FUNCTION public.code_session_commands_fill_sender();

ALTER TABLE public.code_session_commands ALTER COLUMN sender_id SET NOT NULL;
CREATE INDEX code_session_commands_sender_idx ON public.code_session_commands (sender_id);

CREATE TABLE public.code_device_shares (
  -- The machine's owner, and the machine (`code_devices` is keyed by both).
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_id uuid NOT NULL,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, device_id, project_id),
  -- Removing the machine ends its shares.
  FOREIGN KEY (user_id, device_id) REFERENCES public.code_devices(user_id, id) ON DELETE CASCADE
);
CREATE INDEX code_device_shares_project_idx ON public.code_device_shares (project_id);

ALTER TABLE public.code_device_shares ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.code_device_shares FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.code_device_shares TO service_role;

-- The owner's devices hear what they heard before; the members of each
-- project the machine is shared with hear it too.
CREATE OR REPLACE FUNCTION public.broadcast_code_device() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_row public.code_devices%ROWTYPE := COALESCE(NEW, OLD);
  v_message jsonb;
  v_project uuid;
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
  v_message := pg_catalog.jsonb_build_object(
    'operation', TG_OP, 'table', TG_TABLE_NAME, 'schema', 'public',
    'record', pg_catalog.jsonb_build_object('id', v_row.id, 'user_id', v_row.user_id),
    'old_record', NULL
  );
  PERFORM realtime.send(v_message, TG_OP, 'user:' || v_row.user_id, true);
  FOR v_project IN
    SELECT s.project_id FROM public.code_device_shares s
    WHERE s.user_id = v_row.user_id AND s.device_id = v_row.id
  LOOP
    PERFORM realtime.send(v_message, TG_OP, 'project:' || v_project, true);
  END LOOP;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;

-- A machine shared or no longer shared: the project's members and the
-- owner's devices refetch the machines, as for a change of the machine.
CREATE FUNCTION public.broadcast_code_device_share() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_row public.code_device_shares%ROWTYPE := COALESCE(NEW, OLD);
  v_message jsonb := pg_catalog.jsonb_build_object(
    'operation', 'UPDATE', 'table', 'code_devices', 'schema', 'public',
    'record', pg_catalog.jsonb_build_object('id', v_row.device_id, 'user_id', v_row.user_id),
    'old_record', NULL
  );
BEGIN
  PERFORM realtime.send(v_message, 'UPDATE', 'project:' || v_row.project_id, true);
  PERFORM realtime.send(v_message, 'UPDATE', 'user:' || v_row.user_id, true);
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.broadcast_code_device_share() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER code_device_shares_broadcast
  AFTER INSERT OR DELETE ON public.code_device_shares
  FOR EACH ROW EXECUTE FUNCTION public.broadcast_code_device_share();

COMMIT;
