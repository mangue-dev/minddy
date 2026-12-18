-- MIN-1212: choose a project's repository folder on a runner from another
-- device.
--
-- A runner often sits where nobody can open a folder dialog: a VPS, a Mac
-- mini in a cupboard. Its owner browses its folders from minddy instead, and
-- links the one that holds the project's repository. Each step is a request
-- addressed to the runner, which takes it with its commands and answers it:
--
-- - `browse`: the subfolders of a folder on the machine, and which of them
--   are git repositories;
-- - `link_repo`: links a folder to a project on that machine, as
--   `minddy-runner repo add` does there.
--
-- The folder asked for and the answer are sealed under the owner's user key,
-- like the machine's name: only its owner reads them. A request lives for a
-- minute unanswered; its sender deletes it once read, and retention deletes
-- the rest after a day. Read and written through the API only (service role).
--
-- Additive only: the previous release neither reads nor writes the table.

BEGIN;

CREATE TABLE public.code_machine_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- The machine that answers it.
  device_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('browse', 'link_repo')),
  -- What the request asks, as JSON text, sealed when encryption is on.
  payload text NOT NULL CHECK (char_length(payload) <= 20000),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'taken', 'done', 'failed')),
  -- Why it failed: a short code the sender shows (`not_found`, `not_git`…).
  reason text CHECK (char_length(reason) <= 50),
  -- The machine's answer, as JSON text, sealed when encryption is on.
  result text CHECK (char_length(result) <= 400000),
  created_at timestamptz NOT NULL DEFAULT now(),
  taken_at timestamptz,
  finished_at timestamptz
);
CREATE INDEX code_machine_requests_inbox_idx ON public.code_machine_requests (user_id, device_id, created_at)
  WHERE status = 'pending';
CREATE INDEX code_machine_requests_created_idx ON public.code_machine_requests (created_at);

ALTER TABLE public.code_machine_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.code_machine_requests FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.code_machine_requests TO service_role;

COMMIT;
