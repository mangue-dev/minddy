-- MIN-1307: auto-fix is set for each pull request of a conversation.
--
-- MIN-1252 kept it on `code_sessions`, for the one pull request the
-- conversation led with. It moves to `code_session_pull_requests`, with the
-- same meaning for each pull request: `auto_fix_attempts` counts the fixes
-- asked for since the CI last passed, `auto_fix_head_sha` is the last commit
-- one was asked for, and `auto_fix_command_id` the command that carried it (no
-- foreign key: commands are purged after a few days). The unique index keeps
-- two conversations from fixing the same pull request at once.
--
-- The settings in force are copied. The four columns of `code_sessions` stay
-- for the previous release, which still reads and writes them; the next one
-- does not.

BEGIN;

ALTER TABLE public.code_session_pull_requests
  ADD COLUMN auto_fix boolean NOT NULL DEFAULT false,
  ADD COLUMN auto_fix_attempts integer NOT NULL DEFAULT 0,
  ADD COLUMN auto_fix_head_sha text,
  ADD COLUMN auto_fix_command_id uuid;

CREATE UNIQUE INDEX code_session_pull_requests_auto_fix_idx
  ON public.code_session_pull_requests (pull_request_id) WHERE auto_fix;

INSERT INTO public.code_session_pull_requests AS link
  (session_id, pull_request_id, auto_fix, auto_fix_attempts, auto_fix_head_sha, auto_fix_command_id)
SELECT id, pull_request_id, true, auto_fix_attempts, auto_fix_head_sha, auto_fix_command_id
FROM public.code_sessions
WHERE archived_at IS NULL AND auto_fix_pull_request_id = pull_request_id
ON CONFLICT (session_id, pull_request_id) DO UPDATE SET
  auto_fix = true,
  auto_fix_attempts = EXCLUDED.auto_fix_attempts,
  auto_fix_head_sha = EXCLUDED.auto_fix_head_sha,
  auto_fix_command_id = EXCLUDED.auto_fix_command_id;

COMMIT;
