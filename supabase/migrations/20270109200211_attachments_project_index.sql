-- MIN-910: every project board read lists the project's issue-level resources
-- to count them per ticket (lib/server/project-working-set-readers.ts):
-- `project_id = $1 AND comment_id IS NULL ORDER BY id`, in keyset pages.
-- No index led with `project_id`, so each board read scanned the table.
CREATE INDEX IF NOT EXISTS idx_attachments_project_resources
  ON public.attachments (project_id, id)
  WHERE comment_id IS NULL;
