-- MIN-1216: a code agent conversation remembers what its current turn was
-- asked to do, so a board card can say it: plan the issue, review a plan or
-- an implementation, or work (implement, fix, or a prompt of the person's
-- own). The person's device sets it with each message it sends; null, as on
-- every earlier conversation, reads as work.
--
-- Additive only: the previous release never reads the column, and its
-- inserts leave it null.

BEGIN;

ALTER TABLE public.code_sessions
  ADD COLUMN turn_kind text CHECK (turn_kind IN ('plan', 'review', 'work'));

COMMIT;
