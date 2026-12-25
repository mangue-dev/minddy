-- A command that stops one shell command an agent left in the background on
-- another machine (MIN-1334).
BEGIN;

ALTER TABLE public.code_session_commands
  DROP CONSTRAINT code_session_commands_kind_check,
  ADD CONSTRAINT code_session_commands_kind_check
    CHECK (kind IN ('send', 'interrupt', 'respond', 'start', 'update', 'permission_mode', 'stop_command'));

COMMIT;
