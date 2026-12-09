-- MIN-910: counts that readers computed in JavaScript from whole row lists.
--
-- Each function groups in SQL and returns one JSON value, so the result is
-- never cut by PostgREST's row cap (the row reads it replaces stopped at the
-- cap without an error) and the response carries one entry per group instead
-- of one per row. The functions only count plaintext columns.
--
-- The three reads that a signed-in client makes are SECURITY INVOKER: the
-- caller's RLS still decides which rows count. The feedback tally reads
-- RLS deny-all tables and is granted to the service role only, which calls it
-- with project ids it has already checked.

-- Issue-level resources per ticket for the project board
-- (lib/server/project-working-set-readers.ts): { issue_id: count }.
CREATE OR REPLACE FUNCTION public.issue_resource_counts(p_project_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT coalesce(jsonb_object_agg(tally.issue_id, tally.n), '{}'::jsonb)
  FROM (
    SELECT attachment.issue_id, count(*) AS n
    FROM public.attachments AS attachment
    WHERE attachment.project_id = p_project_id
      AND attachment.comment_id IS NULL
      AND attachment.issue_id IS NOT NULL
    GROUP BY attachment.issue_id
  ) AS tally
$$;

-- Linked tickets per objective, status and effort for objective progress
-- (MCP minddy_list_objectives). The points formula stays in lib/cycle.ts:
-- [{ objective_id, status, effort, n }].
CREATE OR REPLACE FUNCTION public.objective_issue_tally(p_project_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'objective_id', tally.objective_id, 'status', tally.status,
    'effort', tally.effort, 'n', tally.n)), '[]'::jsonb)
  FROM (
    SELECT issue.objective_id, issue.status, issue.effort, count(*) AS n
    FROM public.issues AS issue
    WHERE issue.project_id = p_project_id
      AND issue.objective_id IS NOT NULL
      AND issue.deleted_at IS NULL
    GROUP BY issue.objective_id, issue.status, issue.effort
  ) AS tally
$$;

-- Tickets in triage per live project the caller can read
-- (GET /api/me/triage-counts): { project_id: count }.
CREATE OR REPLACE FUNCTION public.triage_issue_counts()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT coalesce(jsonb_object_agg(tally.project_id, tally.n), '{}'::jsonb)
  FROM (
    SELECT issue.project_id, count(*) AS n
    FROM public.issues AS issue
    JOIN public.projects AS project ON project.id = issue.project_id
    WHERE issue.status = 'triage'
      AND issue.deleted_at IS NULL
      AND project.deleted_at IS NULL
    GROUP BY issue.project_id
  ) AS tally
$$;

-- Open or planned feedback per project (GET /api/me/triage-counts), for the
-- project ids the caller was already shown: { project_id: count }.
CREATE OR REPLACE FUNCTION public.open_feedback_counts(p_project_ids uuid[])
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT coalesce(jsonb_object_agg(tally.project_id, tally.n), '{}'::jsonb)
  FROM (
    SELECT post.project_id, count(*) AS n
    FROM public.feedback_posts AS post
    WHERE post.project_id = ANY (p_project_ids)
      AND post.deleted_at IS NULL
      AND post.merged_into_id IS NULL
      AND post.status IN ('open', 'planned')
    GROUP BY post.project_id
  ) AS tally
$$;

REVOKE ALL ON FUNCTION public.issue_resource_counts(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.objective_issue_tally(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.triage_issue_counts() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.open_feedback_counts(uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.issue_resource_counts(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.objective_issue_tally(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.triage_issue_counts() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.open_feedback_counts(uuid[]) TO service_role;
