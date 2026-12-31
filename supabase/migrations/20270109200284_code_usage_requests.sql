-- MIN-1431: show the coding agents' plan usage live on every device.
--
-- A device that shows it asks each of its owner's online computers to read
-- the plans again: a `usage` request, taken like the two others. The computer
-- answers by sending its reading, kept in `code_devices.usage` (percentages,
-- reset times and model names, as MIN-1212 defined it), which deletes the
-- request. Its payload is an empty object.
--
-- Compatible with the previous release: it never makes such a request, and
-- reports one it cannot read as failed.

BEGIN;

ALTER TABLE public.code_machine_requests
  DROP CONSTRAINT code_machine_requests_kind_check,
  ADD CONSTRAINT code_machine_requests_kind_check CHECK (kind IN ('browse', 'link_repo', 'usage'));

COMMIT;
