-- begin_numo_turn refuses a second active turn on a conversation with a code
-- of its own, so the application stops matching the text of the message
-- (MIN-1120). SQLSTATE NM001 is `conversation_busy`.
--
-- Compatible with the previous release in both directions: the message stays
-- `conversation_busy`, which the previous code matches, and the new code also
-- accepts the former SQLSTATE 55000 until this migration is applied. Only the
-- raise changes; the signature, body and grants are those of
-- 20270109200049_drop_code_agent_schema.sql.
CREATE OR REPLACE FUNCTION public.begin_numo_turn(p_conversation_id uuid, p_user_id uuid, p_request_id uuid, p_run_id uuid, p_intent jsonb, p_model text, p_reasoning_level text, p_message_id uuid, p_user_payload_version integer, p_content text, p_context jsonb, p_metadata jsonb)
 RETURNS numo_assistant_turns
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_turn public.numo_assistant_turns%ROWTYPE;
BEGIN
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('numo-conversation:' || p_conversation_id::text, 516)
  );
  IF NOT EXISTS (
    SELECT 1 FROM public.conversations
    WHERE id = p_conversation_id AND user_id = p_user_id
  ) THEN RAISE EXCEPTION 'conversation_not_found' USING ERRCODE = 'P0002'; END IF;

  SELECT * INTO v_turn FROM public.numo_assistant_turns
  WHERE conversation_id = p_conversation_id AND request_id = p_request_id;
  IF v_turn.id IS NOT NULL THEN RETURN v_turn; END IF;
  IF EXISTS (
    SELECT 1 FROM public.numo_assistant_turns
    WHERE conversation_id = p_conversation_id
      AND status IN (
        'queued', 'running', 'stopping', 'retryable', 'reconciling'
      )
  ) THEN RAISE EXCEPTION 'conversation_busy' USING ERRCODE = 'NM001'; END IF;

  INSERT INTO public.numo_assistant_turns (
    conversation_id, user_id, request_id, run_id, intent, model, reasoning_level
  ) VALUES (
    p_conversation_id, p_user_id, p_request_id, p_run_id,
    COALESCE(p_intent, '{}'::jsonb), p_model, p_reasoning_level
  ) RETURNING * INTO v_turn;
  INSERT INTO public.assistant_messages (
    id, conversation_id, turn_id, role, content, context, metadata, user_payload_version
  ) VALUES (
    p_message_id, p_conversation_id, v_turn.id, 'user', p_content, p_context,
    COALESCE(p_metadata, '{}'::jsonb), p_user_payload_version
  );
  UPDATE public.conversations
  SET status = 'generating', error_message = NULL, updated_at = now()
  WHERE id = p_conversation_id;
  RETURN v_turn;
END;
$function$;
