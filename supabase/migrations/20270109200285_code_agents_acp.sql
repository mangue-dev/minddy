-- MIN-1281: more code agents. Antigravity, GitHub Copilot, Kimi Code, and
-- `acp`, any other agent a person adds to their computer by its command, all
-- driven over the Agent Client Protocol. That command stays on the computer:
-- nothing here holds it. An added agent's name is an account's name (MIN-1280).
--
-- Compatible with the previous release: it only writes the three older ids,
-- and leaves out of a computer's list those it does not know.

BEGIN;

ALTER TABLE public.code_sessions
  DROP CONSTRAINT code_sessions_cli_check,
  ADD CONSTRAINT code_sessions_cli_check
    CHECK (cli IN ('claude', 'codex', 'opencode', 'antigravity', 'copilot', 'kimi', 'acp'));

ALTER TABLE public.code_devices
  DROP CONSTRAINT code_devices_clis_check,
  ADD CONSTRAINT code_devices_clis_check
    CHECK (clis <@ ARRAY['claude', 'codex', 'opencode', 'antigravity', 'copilot', 'kimi', 'acp']::text[]);

COMMIT;
