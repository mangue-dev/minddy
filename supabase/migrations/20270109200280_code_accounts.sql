-- MIN-1280: several accounts of one CLI on a machine.
--
-- A person can add accounts to Claude Code and Codex on each of their
-- machines, next to the one the CLI is signed in with. A conversation keeps
-- the account it runs with (`cli_account_id`), an id its machine made; null is
-- the CLI's own account, as on every earlier conversation. A machine reports
-- which accounts are ready on it (`cli_accounts`), so its owner can pick one
-- from another device: a JSON object from CLI to ids and names, sealed under
-- their user key like the machine's own name. No address and no credential of
-- an account ever leaves its machine.
--
-- Neither column is granted to `authenticated`: the server alone reads them.
--
-- Additive only: the previous release neither reads nor writes them.

BEGIN;

ALTER TABLE public.code_sessions
  ADD COLUMN cli_account_id text CHECK (cli_account_id ~ '^[0-9a-f]{12}$');

ALTER TABLE public.code_devices
  ADD COLUMN cli_accounts text CHECK (char_length(cli_accounts) <= 20000);

COMMIT;
