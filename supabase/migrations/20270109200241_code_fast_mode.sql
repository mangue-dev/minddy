-- MIN-1205: a code agent conversation remembers whether it runs in its CLI's
-- fast mode (Claude Code's fast mode, Codex's "Fast" service tier), as it
-- remembers its model and thinking level, so every device shows the same
-- choice and the computer restarts the CLI in it.
--
-- Additive only: the previous release never reads the column, and its
-- inserts get the default.

BEGIN;

ALTER TABLE public.code_sessions
  ADD COLUMN fast_mode boolean NOT NULL DEFAULT false;

COMMIT;
