-- MIN-1355: the owner of a code agent conversation takes it off an issue.
--
-- A conversation is on an issue by its own `issue_id`, or because its pull
-- request is linked to the issue. Clearing `issue_id` leaves the second case:
-- the conversation that opened an issue's pull request would stay in its Code
-- tab, readable by the project's members. `unlinked_issue_ids` holds the issues
-- it was taken off, which its pull request no longer brings it to. The pull
-- request keeps its own link to the issue.
--
-- Compatible with the previous release: it neither reads nor writes the
-- column, and still lists such a conversation by its pull request.

BEGIN;

ALTER TABLE public.code_sessions
  ADD COLUMN unlinked_issue_ids uuid[] NOT NULL DEFAULT '{}';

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
                  AND NOT (i.id = ANY (code_sessions.unlinked_issue_ids))
              )
            )
          )
        )
    END
  );

CREATE OR REPLACE FUNCTION public.broadcast_code_session() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_row public.code_sessions%ROWTYPE := COALESCE(NEW, OLD);
  v_before jsonb := NULL;
  v_title_changed boolean := false;
  v_shared boolean := v_row.issue_id IS NOT NULL;
  v_unlinked uuid[] := v_row.unlinked_issue_ids;
  v_message jsonb;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    v_before := pg_catalog.jsonb_build_object(
      'id', OLD.id, 'issue_id', OLD.issue_id, 'pull_request_id', OLD.pull_request_id,
      'status', OLD.status, 'model', OLD.model, 'effort', OLD.effort,
      'updated_at', OLD.updated_at, 'heartbeat_at', OLD.heartbeat_at, 'archived_at', OLD.archived_at
    );
    v_title_changed := OLD.title IS DISTINCT FROM NEW.title;
    -- Leaving its issue: the project's lists drop it on this last event.
    v_shared := v_shared OR OLD.issue_id IS NOT NULL;
    -- The same for an issue only its pull request brought it to.
    IF OLD.unlinked_issue_ids IS DISTINCT FROM NEW.unlinked_issue_ids THEN
      v_unlinked := '{}';
    END IF;
  END IF;
  IF NOT v_shared AND v_row.pull_request_id IS NOT NULL THEN
    v_shared := EXISTS (
      SELECT 1
      FROM public.pull_request_issues l
      JOIN public.issues i ON i.id = l.issue_id
      WHERE l.pull_request_id = v_row.pull_request_id
        AND i.project_id = v_row.project_id
        AND i.deleted_at IS NULL
        AND NOT (i.id = ANY (v_unlinked))
    );
  END IF;
  v_message := pg_catalog.jsonb_build_object(
    'operation', TG_OP, 'table', TG_TABLE_NAME, 'schema', 'public',
    'record', pg_catalog.jsonb_build_object(
      'id', v_row.id, 'project_id', v_row.project_id, 'issue_id', v_row.issue_id,
      'user_id', v_row.user_id, 'pull_request_id', v_row.pull_request_id,
      'status', v_row.status, 'model', v_row.model, 'effort', v_row.effort,
      'updated_at', v_row.updated_at, 'heartbeat_at', v_row.heartbeat_at,
      'archived_at', v_row.archived_at, 'title_changed', v_title_changed
    ),
    'old_record', v_before
  );
  -- One topic only: its owner hears the project's too.
  PERFORM realtime.send(v_message, TG_OP,
    CASE WHEN v_shared THEN 'project:' || v_row.project_id ELSE 'user:' || v_row.user_id END, true);
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.broadcast_code_session() FROM PUBLIC, anon, authenticated;

DROP TRIGGER code_sessions_broadcast ON public.code_sessions;
CREATE TRIGGER code_sessions_broadcast
  AFTER INSERT OR DELETE OR UPDATE OF status, model, effort, permission_mode, branch, title,
    issue_id, pull_request_id, unlinked_issue_ids, updated_at, archived_at
  ON public.code_sessions
  FOR EACH ROW EXECUTE FUNCTION public.broadcast_code_session();

COMMIT;
