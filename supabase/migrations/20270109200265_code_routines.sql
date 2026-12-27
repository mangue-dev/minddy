-- MIN-1362: a routine can run a code agent on one of its owner's computers.
--
-- `agent_routines.code_settings` is what its agent runs with: the CLI, the
-- computer, the model, the worktree and whether a missed run is caught up.
-- Null, the routine starts a Numo conversation, as before. Code routines run
-- on a schedule only: a product event may carry text from outside the
-- project, which must not start an agent with full access to a computer.
--
-- `code_routine_runs` is one row per run, from before its conversation exists:
-- it waits for the computer, then starts, fails to start or is missed. One run
-- of a routine waits at a time, so a computer that comes back catches up once.
--
-- `code_sessions.routine_id` marks the conversations of these runs. They are
-- their owner's alone, show in the routine's history only, and never read as
-- unread: like a routine of Numo's, a run that went well tells nobody.
--
-- Additive only: the previous release neither reads nor writes any of it. No
-- code routine exists before this release writes one.

BEGIN;

ALTER TABLE public.agent_routines
  ADD COLUMN code_settings jsonb,
  ADD CONSTRAINT agent_routines_code_schedule_check
    CHECK (code_settings IS NULL OR trigger_type = 'schedule');

ALTER TABLE public.code_sessions
  ADD COLUMN routine_id uuid REFERENCES public.agent_routines(id) ON DELETE CASCADE;
CREATE INDEX code_sessions_routine_idx ON public.code_sessions (routine_id)
  WHERE routine_id IS NOT NULL;

CREATE TABLE public.code_routine_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  routine_id uuid NOT NULL REFERENCES public.agent_routines(id) ON DELETE CASCADE,
  origin text NOT NULL CHECK (origin IN ('scheduled', 'manual')),
  status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'started', 'failed', 'missed')),
  scheduled_for timestamptz,
  -- When the run was last handed to its computer: also what claims it.
  attempted_at timestamptz,
  session_id uuid REFERENCES public.code_sessions(id) ON DELETE SET NULL,
  -- The `start` command on its way. No foreign key: commands are purged on their own.
  command_id uuid,
  error_code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT code_routine_runs_schedule_check CHECK ((origin = 'scheduled') = (scheduled_for IS NOT NULL))
);
CREATE UNIQUE INDEX code_routine_runs_waiting_unique ON public.code_routine_runs (routine_id)
  WHERE status = 'waiting';
CREATE UNIQUE INDEX code_routine_runs_due_unique ON public.code_routine_runs (routine_id, scheduled_for)
  WHERE origin = 'scheduled';
CREATE INDEX code_routine_runs_routine_idx ON public.code_routine_runs (routine_id, created_at DESC);
CREATE INDEX code_routine_runs_session_idx ON public.code_routine_runs (session_id)
  WHERE session_id IS NOT NULL;
CREATE INDEX code_routine_runs_command_idx ON public.code_routine_runs (command_id)
  WHERE status = 'waiting' AND command_id IS NOT NULL;

CREATE TRIGGER code_routine_runs_set_updated_at
  BEFORE UPDATE ON public.code_routine_runs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Server only: the API reads and writes it.
ALTER TABLE public.code_routine_runs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.code_routine_runs FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.code_routine_runs TO service_role;

-- A pull request its agent opens for an issue does not share the conversation.
ALTER POLICY code_sessions_select ON public.code_sessions
  USING (
    archived_at IS NULL
    AND CASE
      WHEN project_id IS NULL THEN user_id = (SELECT auth.uid())
      ELSE public.can_access_project(project_id)
        AND (
          user_id = (SELECT auth.uid())
          OR (
            routine_id IS NULL
            AND (
              issue_id IS NOT NULL
              OR EXISTS (
                SELECT 1
                FROM public.pull_request_issues l
                JOIN public.issues i ON i.id = l.issue_id
                WHERE l.pull_request_id = code_sessions.pull_request_id
                  AND i.project_id = code_sessions.project_id
                  AND i.deleted_at IS NULL
              )
            )
          )
        )
    END
  );

CREATE OR REPLACE FUNCTION public.code_sessions_mark_unread() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NEW.archived_at IS NOT NULL OR NEW.status = 'running' THEN
    NEW.unread_since := NULL;
  ELSIF NEW.routine_id IS NULL AND OLD.status IN ('running', 'waiting_input') AND NEW.status <> OLD.status THEN
    NEW.unread_since := pg_catalog.now();
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.code_sessions_mark_unread() FROM PUBLIC, anon, authenticated;

COMMIT;
