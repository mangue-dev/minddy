-- MIN-910: the remaining SELECT policies that still ran per-row work.
--
-- 1. Project-scoped tables called `can_access_project(project_id)` once per
--    row (or once per joined parent row). They now compare the project with
--    the caller's project set, computed once per statement, as
--    20270109200088_project_scope_policy_reads.sql did for categories,
--    objectives and relations. The set is exactly what the helper accepts:
--    projects the caller owns plus projects the caller belongs to.
--    `projects_select` used the same two tests (`owner_id = auth.uid()` or
--    `is_project_member(id)`) and gets the same set.
-- 2. Owner-scoped tables compared with a bare `auth.uid()`, which Postgres
--    evaluates per row. `(SELECT auth.uid())` is evaluated once per
--    statement (Supabase's auth_rls_initplan advisor).
--
-- Every predicate is otherwise unchanged; ALTER POLICY keeps each policy's
-- name, command and roles. Write policies are not touched, nor are the
-- policies of tables `authenticated` cannot select (integrations,
-- project_invitations, billing_accounts): they never run.

-- 1. Project-scoped reads.

ALTER POLICY agent_routines_select ON public.agent_routines
  USING ((project_id IN (SELECT public.accessible_project_ids())) AND (deleted_at IS NULL));

ALTER POLICY github_issue_comment_syncs_select ON public.github_issue_comment_syncs
  USING (EXISTS (SELECT 1 FROM public.issues WHERE ((issues.id = github_issue_comment_syncs.issue_id) AND (issues.project_id IN (SELECT public.accessible_project_ids())))));

ALTER POLICY github_issue_sync_metadata_select ON public.github_issue_sync_metadata
  USING (EXISTS (SELECT 1 FROM public.issues WHERE ((issues.id = github_issue_sync_metadata.issue_id) AND (issues.project_id IN (SELECT public.accessible_project_ids())))));

ALTER POLICY numo_routine_occurrences_select ON public.numo_routine_occurrences
  USING (EXISTS (SELECT 1 FROM public.agent_routines routine WHERE ((routine.id = numo_routine_occurrences.routine_id) AND (routine.project_id IN (SELECT public.accessible_project_ids())))));

ALTER POLICY page_files_select ON public.page_files
  USING (project_id IN (SELECT public.accessible_project_ids()));

ALTER POLICY page_links_select ON public.page_links
  USING (project_id IN (SELECT public.accessible_project_ids()));

ALTER POLICY page_versions_select ON public.page_versions
  USING (project_id IN (SELECT public.accessible_project_ids()));

ALTER POLICY pages_select ON public.pages
  USING ((project_id IN (SELECT public.accessible_project_ids())) AND (deleted_at IS NULL));

ALTER POLICY pr_comment_edits_select ON public.pr_comment_edits
  USING (EXISTS (SELECT 1 FROM public.project_git_links l WHERE ((l.provider = pr_comment_edits.provider) AND (l.repo_full_name = pr_comment_edits.repo_full_name) AND (l.project_id IN (SELECT public.accessible_project_ids())))));

ALTER POLICY project_git_links_select ON public.project_git_links
  USING (project_id IN (SELECT public.accessible_project_ids()));

ALTER POLICY projects_select ON public.projects
  USING (id IN (SELECT public.accessible_project_ids()));

ALTER POLICY pull_request_syncs_select ON public.pull_request_syncs
  USING (EXISTS (SELECT 1 FROM public.project_git_links l WHERE ((l.provider = pull_request_syncs.provider) AND (l.repo_full_name = pull_request_syncs.repo_full_name) AND (l.project_id IN (SELECT public.accessible_project_ids())))));

ALTER POLICY pull_requests_select ON public.pull_requests
  USING (EXISTS (SELECT 1 FROM public.project_git_links l WHERE ((l.provider = pull_requests.provider) AND (l.repo_full_name = pull_requests.repo_full_name) AND (l.project_id IN (SELECT public.accessible_project_ids())))));

ALTER POLICY views_select ON public.views
  USING (((project_id IS NULL) AND (user_id = (SELECT auth.uid()))) OR ((project_id IS NOT NULL) AND (project_id IN (SELECT public.accessible_project_ids())) AND ((user_id IS NULL) OR (user_id = (SELECT auth.uid())))));

-- 2. Owner-scoped reads.

ALTER POLICY assistant_active_conversation_select ON public.assistant_active_conversation
  USING (user_id = (SELECT auth.uid()));

ALTER POLICY assistant_messages_select ON public.assistant_messages
  USING (EXISTS (SELECT 1 FROM public.conversations c WHERE ((c.id = assistant_messages.conversation_id) AND (c.user_id = (SELECT auth.uid())))));

ALTER POLICY conversations_select ON public.conversations
  USING (user_id = (SELECT auth.uid()));

ALTER POLICY notifications_select ON public.notifications
  USING (user_id = (SELECT auth.uid()));

ALTER POLICY numo_assistant_turns_select ON public.numo_assistant_turns
  USING ((user_id = (SELECT auth.uid())) AND (EXISTS (SELECT 1 FROM public.conversations c WHERE ((c.id = numo_assistant_turns.conversation_id) AND (c.user_id = (SELECT auth.uid()))))));

ALTER POLICY numo_turn_events_select ON public.numo_turn_events
  USING (EXISTS (SELECT 1 FROM public.numo_assistant_turns t WHERE ((t.id = numo_turn_events.turn_id) AND (t.user_id = (SELECT auth.uid())))));

ALTER POLICY page_viewers_select ON public.page_viewers
  USING (user_id = (SELECT auth.uid()));

ALTER POLICY project_members_select ON public.project_members
  USING (((SELECT auth.uid()) = user_id) OR public.is_project_owner(project_id));

ALTER POLICY stat_events_select ON public.stat_events
  USING (user_id = (SELECT auth.uid()));
