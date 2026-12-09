-- MIN-910: `cleanup_routine_events()` deletes journal rows older than 30 days
-- (`created_at < now() - interval '30 days'`). The only index on `created_at`
-- is partial (unrouted rows), so every call scanned the whole journal. The
-- routines clock now calls it every five minutes instead of every write; this
-- index keeps each call to the few rows that are actually old.
CREATE INDEX IF NOT EXISTS routine_events_created_at
  ON public.routine_events (created_at);
