-- Indexes for the lookups that scanned whole tables in production and preview
-- (MIN-1387, MIN-1389). Deleting a parent row makes Postgres look for its rows
-- in each child table by foreign key; without an index that is one full scan
-- per deleted parent. Nullable keys get a partial index: a foreign key lookup
-- never searches for NULL, and most of these columns are mostly NULL.

-- Every index on `project_id` here was partial (rows not processed yet), so
-- each deleted project scanned the 30 days of the journal.
CREATE INDEX IF NOT EXISTS routine_events_project
  ON public.routine_events (project_id);

CREATE INDEX IF NOT EXISTS rich_document_batches_project
  ON public.rich_document_batches (project_id);
CREATE INDEX IF NOT EXISTS rich_document_batches_author
  ON public.rich_document_batches (author_id) WHERE author_id IS NOT NULL;
-- `purge_clear_rich_documents()` looks for clear steps every hour, in this
-- order. Once they are all encrypted the index is empty and the pass is free.
CREATE INDEX IF NOT EXISTS rich_document_batches_clear
  ON public.rich_document_batches (document_id, base_revision) WHERE encryption_version = 0;

CREATE INDEX IF NOT EXISTS issue_events_actor
  ON public.issue_events (actor_id) WHERE actor_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS issue_events_api_key
  ON public.issue_events (api_key_id) WHERE api_key_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS issue_events_guest
  ON public.issue_events (guest_id) WHERE guest_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS issue_events_integration
  ON public.issue_events (integration_id) WHERE integration_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS issue_relation_inferences_relation
  ON public.issue_relation_inferences (relation_id) WHERE relation_id IS NOT NULL;
