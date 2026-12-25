-- MIN-1307: a code agent conversation keeps every pull request of its work.
--
-- `code_sessions.worked_branches` holds the branches its agent wrote to, as
-- the machine reports them: a JSON list, sealed like the title and the branch.
-- A pull request may reach minddy long after the agent left its branch.
--
-- `code_session_pull_requests` holds the pull requests found from them.
-- `code_sessions.pull_request_id` stays the one the conversation leads with:
-- its options, its automatic fixes, and who else may read the conversation. A
-- pull request listed here alone shares nothing, so no policy changes.
--
-- Server only: the API reads and writes both, and no client role is granted
-- anything.
--
-- Additive only: the previous release neither reads nor writes them. A
-- conversation without a row here shows its `pull_request_id`, as before.

BEGIN;

ALTER TABLE public.code_sessions
  ADD COLUMN worked_branches text;

CREATE TABLE public.code_session_pull_requests (
  session_id uuid NOT NULL REFERENCES public.code_sessions(id) ON DELETE CASCADE,
  pull_request_id uuid NOT NULL REFERENCES public.pull_requests(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (session_id, pull_request_id)
);
CREATE INDEX code_session_pull_requests_pull_request_idx
  ON public.code_session_pull_requests (pull_request_id);

ALTER TABLE public.code_session_pull_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.code_session_pull_requests FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.code_session_pull_requests TO service_role;

COMMIT;
