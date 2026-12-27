-- MIN-1363: a code agent conversation is known to have opened a pull request.
--
-- Two conversations can work in one folder. The account's defaults for a new
-- pull request (MIN-1315) went to the first one linked to it, which may only
-- have been there. `opened` marks the one whose agent ran the command that
-- created the pull request; the unique index keeps it to one conversation.
--
-- That command may be seen after another conversation was given the defaults,
-- which then move. `auto_fix_by_hand` and `auto_merge_by_hand` tell what a
-- person set, on any conversation of the pull request, and nothing moves.
--
-- Server only, like the rest of the table. Additive: the previous release
-- neither reads nor writes these columns.

BEGIN;

ALTER TABLE public.code_session_pull_requests
  ADD COLUMN opened boolean NOT NULL DEFAULT false,
  ADD COLUMN auto_fix_by_hand boolean NOT NULL DEFAULT false,
  ADD COLUMN auto_merge_by_hand boolean NOT NULL DEFAULT false;

CREATE UNIQUE INDEX code_session_pull_requests_opened_idx
  ON public.code_session_pull_requests (pull_request_id) WHERE opened;

COMMIT;
