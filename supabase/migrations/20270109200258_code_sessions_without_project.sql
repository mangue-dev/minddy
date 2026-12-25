-- MIN-1308: a code agent conversation without a project, or without the
-- project's folder.
--
-- `without_folder`: the agent works in a folder of its own that minddy keeps
-- on the machine, even when the project's folder is linked there later. The
-- choice belongs to the conversation, so that resuming it finds the same place.
--
-- Without a project, a conversation is personal: its owner alone reads it, it
-- runs on a machine of theirs, and nothing links it to an issue or to a pull
-- request. Its content is sealed under its owner's user key.
--
-- Compatible with the previous release: it always writes a project, and reads
-- a row without one as a conversation the caller cannot open.
BEGIN;

ALTER TABLE public.code_sessions
  ALTER COLUMN project_id DROP NOT NULL,
  ADD COLUMN without_folder boolean NOT NULL DEFAULT false,
  ADD CONSTRAINT code_sessions_without_project_check CHECK (
    project_id IS NOT NULL OR (
      without_folder
      AND origin = 'free'
      AND issue_id IS NULL
      AND pull_request_id IS NULL
      AND device_user_id = user_id
    )
  );

ALTER POLICY code_sessions_select ON public.code_sessions
  USING (
    archived_at IS NULL
    AND CASE
      WHEN project_id IS NULL THEN user_id = (SELECT auth.uid())
      ELSE public.can_access_project(project_id)
        AND (
          user_id = (SELECT auth.uid())
          OR issue_id IS NOT NULL
          OR EXISTS (
            SELECT 1
            FROM public.pull_request_issues l
            JOIN public.issues i ON i.id = l.issue_id
            WHERE l.pull_request_id = code_sessions.pull_request_id
              AND i.project_id = code_sessions.project_id
              AND i.deleted_at IS NULL
          )
        )
    END
  );

COMMIT;
