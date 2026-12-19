-- MIN-1215: minddy's tools for a teammate's conversation on a shared runner,
-- in that conversation's project only.
--
-- The CLI of a teammate's conversation runs on the runner's owner's machine.
-- It gets an MCP token of the teammate's, from a grant limited to the
-- conversation's project: the MCP server refuses every other project and the
-- tools that span the account. The grant names the share it comes from, so
-- unsharing the project or removing the machine deletes it, and its token
-- stops working at once rather than at its expiry.
--
-- A grant has all three columns or none. Every grant before this release has
-- none, and keeps the whole access of its person.
--
-- Additive only: the previous release reads none of the new columns and
-- issues no limited grant.

BEGIN;

ALTER TABLE public.oauth_grants
  ADD COLUMN project_id uuid,
  ADD COLUMN shared_device_user_id uuid,
  ADD COLUMN shared_device_id uuid;

ALTER TABLE public.oauth_grants
  ADD CONSTRAINT oauth_grants_shared_device_check CHECK (
    (project_id IS NULL) = (shared_device_user_id IS NULL)
    AND (project_id IS NULL) = (shared_device_id IS NULL)
  ),
  ADD CONSTRAINT oauth_grants_shared_device_fkey
    FOREIGN KEY (shared_device_user_id, shared_device_id, project_id)
    REFERENCES public.code_device_shares (user_id, device_id, project_id) ON DELETE CASCADE;

CREATE INDEX oauth_grants_shared_device_idx ON public.oauth_grants (shared_device_user_id, shared_device_id, project_id)
  WHERE project_id IS NOT NULL;

COMMIT;
