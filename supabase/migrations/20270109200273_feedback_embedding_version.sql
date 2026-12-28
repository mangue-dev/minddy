-- The embedding model a feedback vector was computed with (MIN-1366), as
-- `provider:model:dimensions`. Vectors of two models are never compared. NULL
-- means unknown: the application recomputes the vector before using it.
ALTER TABLE public.feedback_posts ADD COLUMN embedding_version text;

-- As in 20270109200032, plus `embedding_version`.
CREATE OR REPLACE FUNCTION public.save_feedback_post_content(
  p_id uuid, p_project_id uuid, p_revision bigint, p_updates jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_before public.feedback_posts%ROWTYPE; v_after public.feedback_posts%ROWTYPE;
  previous_setting text := current_setting('minddy.encryption_maintenance', true);
BEGIN
  IF p_updates IS NULL OR jsonb_typeof(p_updates) <> 'object' OR p_updates = '{}'::jsonb OR
    p_updates - ARRAY['title','body','submitted_title','submitted_body','translated_title',
      'translated_body','moderation_reason','embedding','encrypted_content','encryption_version',
      'status','is_public','review_state','classified_at','analyzed_at','analysis_claimed_at',
      'analysis_failures','source_language','translated_language','sensitivity',
      'suggested_merge_into_id','suggested_confidence','objective_id','embedding_version'] <> '{}'::jsonb THEN
    RAISE EXCEPTION 'feedback_post_values_invalid' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO v_before FROM public.feedback_posts
    WHERE id = p_id AND project_id = p_project_id AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'feedback_post_not_found' USING ERRCODE = 'P0002'; END IF;
  IF v_before.encryption_revision <> p_revision THEN
    RAISE EXCEPTION 'feedback_post_revision_conflict' USING ERRCODE = '40001';
  END IF;
  IF p_updates ? 'objective_id' AND v_before.merged_into_id IS NOT NULL THEN
    RAISE EXCEPTION 'feedback_post_already_merged' USING ERRCODE = '40001';
  END IF;
  v_after := jsonb_populate_record(v_before, p_updates);
  -- Only a recomputed vector names its version: the post itself did not change,
  -- so its edit time stays.
  IF p_updates ? 'embedding_version' THEN
    PERFORM set_config('minddy.encryption_maintenance', 'on', true);
  END IF;
  UPDATE public.feedback_posts SET
    objective_id = v_after.objective_id,
    title = v_after.title, body = v_after.body,
    submitted_title = v_after.submitted_title, submitted_body = v_after.submitted_body,
    translated_title = v_after.translated_title, translated_body = v_after.translated_body,
    moderation_reason = v_after.moderation_reason, embedding = v_after.embedding,
    embedding_version = v_after.embedding_version,
    encrypted_content = v_after.encrypted_content, encryption_version = v_after.encryption_version,
    status = v_after.status, is_public = v_after.is_public, review_state = v_after.review_state,
    classified_at = v_after.classified_at, analyzed_at = v_after.analyzed_at,
    analysis_claimed_at = v_after.analysis_claimed_at, analysis_failures = v_after.analysis_failures,
    source_language = v_after.source_language, translated_language = v_after.translated_language,
    sensitivity = v_after.sensitivity, suggested_merge_into_id = v_after.suggested_merge_into_id,
    suggested_confidence = v_after.suggested_confidence
    WHERE id = p_id RETURNING * INTO v_after;
  PERFORM set_config('minddy.encryption_maintenance', COALESCE(previous_setting, ''), true);
  RETURN to_jsonb(v_after);
END;
$$;
REVOKE ALL ON FUNCTION public.save_feedback_post_content(uuid,uuid,bigint,jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_feedback_post_content(uuid,uuid,bigint,jsonb)
  TO service_role;
