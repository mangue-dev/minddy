-- A code agent conversation started outside an issue is personal.
--
-- `code_sessions_select` let every member of the project read every row. A
-- member now reads their own conversations, those on an issue, and those on a
-- pull request linked to an issue they can open: the ones an issue's Code tab
-- lists. The API applies the same rule in `authorizeCodeSession`.
--
-- The subquery runs under the caller's own policies, so a link counts only
-- when its pull request and its issue are visible to them.
-- `code_session_events_select` reads `code_sessions` the same way and follows
-- this rule without a change of its own.
--
-- Compatible with the previous release: it reads content through the service
-- role, and only the short code and the tab title of a personal conversation
-- stop resolving for other members.

BEGIN;

ALTER POLICY code_sessions_select ON public.code_sessions
  USING (
    public.can_access_project(project_id)
    AND (
      user_id = (SELECT auth.uid())
      OR issue_id IS NOT NULL
      OR EXISTS (
        SELECT 1 FROM public.pull_request_issues l
        WHERE l.pull_request_id = code_sessions.pull_request_id
      )
    )
  );

COMMIT;
