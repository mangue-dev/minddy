-- MIN-1315: a pull request opened during a code agent conversation can start
-- with auto-merge on, by its owner's account preference.
--
-- The forge refuses it on a draft, and GitLab merges at once when no pipeline
-- runs. `auto_merge_head_sha` keeps the wish, with the commit it was made for,
-- until a later event of the pull request finds it ready. Another commit ends
-- it: the merge is signed by the owner, and someone else may have pushed that
-- commit. Setting auto-merge by hand ends it too.
--
-- Additive only: the previous release neither reads nor writes the column.

BEGIN;

ALTER TABLE public.code_session_pull_requests
  ADD COLUMN auto_merge_head_sha text;

COMMIT;
