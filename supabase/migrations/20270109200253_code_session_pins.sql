-- A code agent conversation can be pinned at the top of its owner's lists.
--
-- `pinned_at` is when its owner pinned it, null when it is not pinned. Only
-- the owner's lists hold a conversation as theirs, so the pin is personal: the
-- API sets it for the owner alone and never shows it to other members. The
-- broadcast of `code_sessions` does not carry it, and pinning leaves
-- `updated_at` as it was.
--
-- Additive only: the previous release neither reads nor writes the column.

BEGIN;

ALTER TABLE public.code_sessions
  ADD COLUMN pinned_at timestamptz;

COMMIT;
