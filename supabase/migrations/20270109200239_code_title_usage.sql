-- MIN-1197: a code agent conversation gets its title from Numo's titler, the
-- small model that already names Numo's conversations. Its calls bill under a
-- new feature, `code_title`.
--
-- The title is written after the session started, and a list shows it: the
-- session's broadcast now says when its title changed (never the title itself,
-- which is encrypted), so lists refetch it.
--
-- Additive only: the previous release never writes the new feature and
-- ignores the new key of the broadcast record.

BEGIN;

ALTER TABLE public.ai_usage DROP CONSTRAINT IF EXISTS ai_usage_feature_check;
ALTER TABLE public.ai_usage
  ADD CONSTRAINT ai_usage_feature_check CHECK ((feature = ANY (ARRAY['numo_chat'::text, 'numo_comment'::text, 'dictation'::text, 'transcription'::text, 'smart_assign'::text, 'smart_fill'::text, 'feedback_classify'::text, 'feedback_analyze'::text, 'embedding'::text, 'agent_code'::text, 'sandbox_compute'::text, 'web_search'::text, 'pr_review'::text, 'import_map'::text, 'landing_demo'::text, 'brief_split'::text, 'feedback_voice'::text, 'routine_code'::text, 'routine_compute'::text, 'jev_decision'::text, 'smart_triage'::text, 'jev_shadow'::text, 'faq_ask'::text, 'issue_embedding'::text, 'issue_relation'::text, 'issue_search'::text, 'numo_wake'::text, 'numo_home_brief'::text, 'merge_message'::text, 'ai_routing'::text, 'code_title'::text])));

CREATE OR REPLACE FUNCTION public.broadcast_code_session() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_row public.code_sessions%ROWTYPE := COALESCE(NEW, OLD);
  v_before jsonb := NULL;
  v_title_changed boolean := false;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    v_before := pg_catalog.jsonb_build_object(
      'id', OLD.id, 'issue_id', OLD.issue_id, 'pull_request_id', OLD.pull_request_id,
      'status', OLD.status, 'model', OLD.model, 'effort', OLD.effort,
      'updated_at', OLD.updated_at, 'heartbeat_at', OLD.heartbeat_at, 'archived_at', OLD.archived_at
    );
    v_title_changed := OLD.title IS DISTINCT FROM NEW.title;
  END IF;
  PERFORM realtime.send(pg_catalog.jsonb_build_object(
    'operation', TG_OP, 'table', TG_TABLE_NAME, 'schema', 'public',
    'record', pg_catalog.jsonb_build_object(
      'id', v_row.id, 'project_id', v_row.project_id, 'issue_id', v_row.issue_id,
      'user_id', v_row.user_id, 'pull_request_id', v_row.pull_request_id,
      'status', v_row.status, 'model', v_row.model, 'effort', v_row.effort,
      'updated_at', v_row.updated_at, 'heartbeat_at', v_row.heartbeat_at,
      'archived_at', v_row.archived_at, 'title_changed', v_title_changed
    ),
    'old_record', v_before
  ), TG_OP, 'project:' || v_row.project_id, true);
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.broadcast_code_session() FROM PUBLIC, anon, authenticated;

COMMIT;
