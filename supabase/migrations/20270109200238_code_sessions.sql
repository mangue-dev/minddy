-- Code agent conversations (MIN-1132): a chat in the desktop app over the CLI
-- the person already uses (Claude Code, Codex, OpenCode).
--
-- A session belongs to its owner and to one project; every member of the
-- project can read it, only the owner writes it, through the API (service
-- role). The live stream travels over desktop IPC and never through the
-- database: the renderer persists finished events in batches.
--
-- The repository and worktree paths stay on the device and never enter these
-- tables. `title`, `branch`, `native_session_id` and the event payloads are
-- sealed under the project key when content encryption is configured
-- (lib/server/code-sessions/code-session-content.ts).

BEGIN;

CREATE TABLE public.code_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  issue_id uuid REFERENCES public.issues(id) ON DELETE SET NULL,
  -- The pull request a conversation was opened from, or the one the agent
  -- opened on the session's branch.
  pull_request_id uuid REFERENCES public.pull_requests(id) ON DELETE SET NULL,
  origin text NOT NULL CHECK (origin IN ('issue', 'pull_request', 'free')),
  cli text NOT NULL CHECK (cli IN ('claude', 'codex', 'opencode')),
  cli_version text CHECK (char_length(cli_version) <= 100),
  native_session_id text,
  -- A random id per desktop installation: a session runs on one device.
  device_id uuid NOT NULL,
  title text,
  branch text,
  model text CHECK (char_length(model) <= 200),
  effort text CHECK (char_length(effort) <= 50),
  permission_mode text CHECK (char_length(permission_mode) <= 50),
  status text NOT NULL DEFAULT 'idle'
    CHECK (status IN ('idle', 'running', 'waiting_input', 'error')),
  heartbeat_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz
);
CREATE INDEX code_sessions_issue_idx ON public.code_sessions (issue_id, created_at DESC)
  WHERE issue_id IS NOT NULL;
CREATE INDEX code_sessions_pull_request_idx ON public.code_sessions (pull_request_id)
  WHERE pull_request_id IS NOT NULL;
CREATE INDEX code_sessions_owner_idx ON public.code_sessions (user_id, updated_at DESC);
CREATE INDEX code_sessions_running_idx ON public.code_sessions (project_id)
  WHERE status IN ('running', 'waiting_input');
CREATE INDEX code_sessions_archived_idx ON public.code_sessions (archived_at)
  WHERE archived_at IS NOT NULL;

CREATE TABLE public.code_session_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.code_sessions(id) ON DELETE CASCADE,
  seq integer NOT NULL CHECK (seq >= 0),
  kind text NOT NULL CHECK (char_length(kind) BETWEEN 1 AND 50),
  -- The event without its envelope, as JSON text, sealed when encryption is on.
  payload text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT code_session_events_seq_unique UNIQUE (session_id, seq)
);

ALTER TABLE public.code_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY code_sessions_select ON public.code_sessions
  FOR SELECT TO authenticated USING (public.can_access_project(project_id));
REVOKE ALL ON public.code_sessions FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.code_sessions TO authenticated;
GRANT ALL ON public.code_sessions TO service_role;

ALTER TABLE public.code_session_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY code_session_events_select ON public.code_session_events
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.code_sessions s
      WHERE s.id = session_id AND public.can_access_project(s.project_id)
    )
  );
REVOKE ALL ON public.code_session_events FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.code_session_events TO authenticated;
GRANT ALL ON public.code_session_events TO service_role;

-- Members follow sessions through the project topic. The record carries no
-- content: listeners refetch through the API, which decodes it. An update says
-- what the row held before, so new events alone, every few seconds while an
-- agent works, refresh the open conversation and not the boards and lists.
CREATE FUNCTION public.broadcast_code_session() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_row public.code_sessions%ROWTYPE := COALESCE(NEW, OLD);
  v_before jsonb := NULL;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    v_before := pg_catalog.jsonb_build_object(
      'id', OLD.id, 'issue_id', OLD.issue_id, 'pull_request_id', OLD.pull_request_id,
      'status', OLD.status, 'model', OLD.model, 'effort', OLD.effort,
      'updated_at', OLD.updated_at, 'heartbeat_at', OLD.heartbeat_at, 'archived_at', OLD.archived_at
    );
  END IF;
  PERFORM realtime.send(pg_catalog.jsonb_build_object(
    'operation', TG_OP, 'table', TG_TABLE_NAME, 'schema', 'public',
    'record', pg_catalog.jsonb_build_object(
      'id', v_row.id, 'project_id', v_row.project_id, 'issue_id', v_row.issue_id,
      'user_id', v_row.user_id, 'pull_request_id', v_row.pull_request_id,
      'status', v_row.status, 'model', v_row.model, 'effort', v_row.effort,
      'updated_at', v_row.updated_at, 'heartbeat_at', v_row.heartbeat_at,
      'archived_at', v_row.archived_at
    ),
    'old_record', v_before
  ), TG_OP, 'project:' || v_row.project_id, true);
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.broadcast_code_session() FROM PUBLIC, anon, authenticated;
-- The heartbeat alone does not broadcast: it changes nothing a member sees.
CREATE TRIGGER code_sessions_broadcast
  AFTER INSERT OR DELETE OR UPDATE OF status, model, effort, permission_mode, branch, title,
    issue_id, pull_request_id, updated_at, archived_at
  ON public.code_sessions
  FOR EACH ROW EXECUTE FUNCTION public.broadcast_code_session();

COMMIT;
