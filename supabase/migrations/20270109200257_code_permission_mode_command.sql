-- A command that changes the permission mode of a turn another machine runs
-- (MIN-1317).
BEGIN;

ALTER TABLE public.code_session_commands
  DROP CONSTRAINT code_session_commands_kind_check,
  ADD CONSTRAINT code_session_commands_kind_check
    CHECK (kind IN ('send', 'interrupt', 'respond', 'start', 'update', 'permission_mode'));

COMMIT;
