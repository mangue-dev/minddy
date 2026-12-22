-- MIN-1252: a code agent conversation can fix its pull request's failing CI
-- by itself. Its owner turns this on for one pull request; when that pull
-- request's CI ends red, the server sends the conversation a message asking
-- the agent for a fix.
--
-- `auto_fix_pull_request_id` is the pull request it is on for. It counts only
-- while it is also the conversation's `pull_request_id`, so a conversation
-- that moves to another pull request does not take it along. The unique index
-- keeps two conversations from fixing the same pull request at once.
-- `auto_fix_attempts` counts the fixes asked for since the CI last passed,
-- `auto_fix_head_sha` is the last commit one was asked for, and
-- `auto_fix_command_id` the command that carried it (no foreign key: commands
-- are purged after a few days).
--
-- Additive only: the previous release reads none of these columns, and its
-- inserts get the defaults.

BEGIN;

ALTER TABLE public.code_sessions
  ADD COLUMN auto_fix_pull_request_id uuid REFERENCES public.pull_requests(id) ON DELETE SET NULL,
  ADD COLUMN auto_fix_attempts integer NOT NULL DEFAULT 0,
  ADD COLUMN auto_fix_head_sha text,
  ADD COLUMN auto_fix_command_id uuid;

CREATE UNIQUE INDEX code_sessions_auto_fix_idx ON public.code_sessions (auto_fix_pull_request_id)
  WHERE auto_fix_pull_request_id IS NOT NULL;

COMMIT;
