-- MIN-1381: a routine can start when a board column becomes empty.
--
-- The journal is written row by row, but "no issue is left in this status" is
-- a fact about the project. Counting later, when the worker reads the journal,
-- would start one occurrence per issue moved out together, so the fact is
-- recorded here, in the transaction that empties the column:
-- - once per statement, so a bulk edit journals one event per emptied column;
-- - under a lock per column, so of two concurrent transactions that move out
--   the last two issues, the second one sees the first one's result.
--
-- The event's subject is an issue that just left; `before_state.status` names
-- the column. Moving the last issue to the trash empties the column too.
-- Creating, restoring or reopening an issue never does.
--
-- Only projects with an enabled event routine pay for the lock, the count and
-- the row. The trigger's own configuration is encrypted, so the check stops at
-- the routine's type.
--
-- Additive: no trigger of the previous release matches the new event value.

BEGIN;

ALTER TABLE public.routine_events
  DROP CONSTRAINT routine_events_event_check,
  ADD CONSTRAINT routine_events_event_check CHECK (event IN (
    'issue.created','issue.updated','issue.status_changed','issue.assigned','issue.comment_added',
    'issue.column_emptied','issue.pull_request','feedback.received','feedback.updated','feedback.comment_added',
    'page.arrived','page.updated','page.comment_added',
    'objective.status_changed','objective.target_date_changed','objective.comment_added',
    'mention.received','routine.finished'));

CREATE FUNCTION public.capture_routine_column_emptied() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  emptied record; headers jsonb; cause uuid; ancestors uuid[] := '{}'; v_actor uuid; v_kind text;
BEGIN
  -- Header attribution is trusted only from our server's service-role calls.
  IF current_user='service_role' OR nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'role'='service_role' THEN
    headers := nullif(current_setting('request.headers',true),'')::jsonb;
    IF headers->>'x-minddy-routine-suppress'='true' THEN RETURN NULL; END IF;
    BEGIN
      SELECT COALESCE(array_agg(value::uuid),'{}') INTO ancestors FROM jsonb_array_elements_text(COALESCE(headers->>'x-minddy-routine-ancestors','[]')::jsonb);
      IF cardinality(ancestors)>8 THEN ancestors := ancestors[1:8]; END IF;
      cause := (headers->>'x-minddy-routine-cause')::uuid;
    EXCEPTION WHEN invalid_text_representation THEN cause := NULL; ancestors := '{}'; END;
  END IF;
  -- Sorted, so two bulk edits take the column locks in the same order.
  FOR emptied IN
    SELECT o.project_id, o.status, (array_agg(o.id ORDER BY o.id))[1] AS issue_id
      FROM old_issues o JOIN new_issues n ON n.id=o.id
      WHERE o.deleted_at IS NULL
        AND (n.deleted_at IS NOT NULL OR n.status IS DISTINCT FROM o.status OR n.project_id IS DISTINCT FROM o.project_id)
      GROUP BY o.project_id, o.status
      ORDER BY o.project_id, o.status
  LOOP
    -- A cascade from a deleted project has nothing left to route.
    IF NOT EXISTS(SELECT 1 FROM public.agent_routines r JOIN public.projects p ON p.id=r.project_id
      WHERE r.project_id=emptied.project_id AND r.trigger_type='event' AND r.enabled AND r.deleted_at IS NULL) THEN CONTINUE; END IF;
    PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(emptied.project_id::text||'column'||emptied.status,1381));
    IF EXISTS(SELECT 1 FROM public.issues i
      WHERE i.project_id=emptied.project_id AND i.status=emptied.status AND i.deleted_at IS NULL) THEN CONTINUE; END IF;
    SELECT a.actor_id, a.actor_kind INTO v_actor, v_kind FROM public.routine_event_actor(NULL) a;
    INSERT INTO public.routine_events(project_id,subject_type,subject_id,event,before_state,after_state,cause_routine_id,cause_routine_ids,actor_id,actor_kind)
      SELECT emptied.project_id,'issue',i.id,'issue.column_emptied',jsonb_build_object('status',emptied.status),
        jsonb_build_object('status',i.status,'assignee',i.assignee_id,'priority',i.priority,'effort',i.effort,'deleted',i.deleted_at),
        cause,ancestors,v_actor,v_kind
      FROM public.issues i WHERE i.id=emptied.issue_id;
  END LOOP;
  RETURN NULL;
END; $$;
REVOKE ALL ON FUNCTION public.capture_routine_column_emptied() FROM PUBLIC,anon,authenticated;

-- Named after `routine_issue_event`, whose rows precede it: PostgreSQL fires
-- AFTER ROW triggers before AFTER STATEMENT ones.
CREATE TRIGGER routine_column_emptied_event AFTER UPDATE ON public.issues
  REFERENCING OLD TABLE AS old_issues NEW TABLE AS new_issues
  FOR EACH STATEMENT EXECUTE FUNCTION public.capture_routine_column_emptied();

COMMIT;
