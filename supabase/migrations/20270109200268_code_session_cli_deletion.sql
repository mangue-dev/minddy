-- MIN-1361: deleting a code agent conversation deletes its CLI's own session.
--
-- That session is a file, or a database row, on the computer that ran the
-- conversation, which may be offline. `cli_delete_after` is set when the
-- conversation is deleted and says from when its computer may take the
-- deletion; taking it moves the date on, so an unconfirmed one is handed over
-- again. It is null once the computer confirmed, and for every conversation
-- deleted before this migration, whose CLI session stays.
--
-- Additive only: the previous release neither reads nor writes the column. The
-- index holds only the few rows whose deletion is not confirmed.

BEGIN;

ALTER TABLE public.code_sessions
  ADD COLUMN cli_delete_after timestamptz;

CREATE INDEX code_sessions_cli_delete_idx
  ON public.code_sessions (device_user_id, device_id, cli_delete_after)
  WHERE cli_delete_after IS NOT NULL;

COMMIT;
