-- "Feedback" becomes an optional tab of the collaboration board (MIN-1060).
--
-- `feedback_boards.enabled` says whether the project's public address is on;
-- `show_feedback` says whether that address carries the feedback tab. A board
-- can gather share links alone.
--
-- Compatible with the previous release: the column defaults to true, so the
-- code that does not know it keeps serving the feedback board as before.

BEGIN;

ALTER TABLE public.feedback_boards
  ADD COLUMN show_feedback boolean NOT NULL DEFAULT true;

COMMENT ON COLUMN public.feedback_boards.show_feedback IS
  'The collaboration board carries the Feedback tab (MIN-1060). False: the public address only gathers the share links placed on it.';

COMMIT;
