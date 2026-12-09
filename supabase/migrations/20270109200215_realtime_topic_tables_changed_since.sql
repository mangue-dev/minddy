-- MIN-910: which tables changed on each of my Realtime topics during the load.
--
-- realtime_topics_changed_since (MIN-875) answers with topic names only. A
-- page load writes to the user topic itself: opening the app records the open
-- tabs (app_tabs INSERT and UPDATE), and that change landed in the window of
-- the page's own first catch-up. The client then re-read every query of the
-- user scope (the board, the issues, the projects, billing, notifications,
-- pull requests: about a dozen requests) on every cold load, for a change that
-- only concerns the tab strip.
--
-- This function answers with the tables that changed on each topic, so the
-- client re-reads only the queries those tables feed. It applies the same
-- access rules as realtime_topics_changed_since: a topic is answered only under
-- the members_receive_broadcasts policy's conditions, so a table name reveals
-- nothing the caller could not receive by joining the channel.
--
-- realtime_topics_changed_since stays for the previous release.

CREATE OR REPLACE FUNCTION public.realtime_topic_tables_changed_since(
  p_topics text[],
  p_window_ms integer
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  topic text;
  readable text[] := '{}';
  changed jsonb;
BEGIN
  IF NOT public.mfa_aal_ok()
     OR NOT public.auth_session_is_current() THEN
    RAISE insufficient_privilege USING MESSAGE = 'Realtime topic access denied';
  END IF;
  IF p_topics IS NULL OR cardinality(p_topics) > 64
     OR p_window_ms IS NULL OR p_window_ms < 0 OR p_window_ms > 600000 THEN
    RAISE invalid_parameter_value USING MESSAGE = 'Invalid Realtime change window';
  END IF;

  FOREACH topic IN ARRAY p_topics LOOP
    IF (topic LIKE 'project:%'
          AND public.can_access_project(public.topic_uuid(topic))
          AND public.realtime_topic_is_current(topic))
       OR (topic LIKE 'user:%'
          AND split_part(topic, ':', 2) = (SELECT auth.uid()::text)
          AND public.realtime_topic_is_current(topic)) THEN
      readable := readable || topic;
    ELSE
      RAISE insufficient_privilege USING MESSAGE = 'Realtime topic access denied';
    END IF;
  END LOOP;

  -- A message without a table name maps to '' so the client treats that
  -- topic as changed in an unknown way and re-reads its whole scope.
  SELECT COALESCE(jsonb_object_agg(per_topic.topic, per_topic.tables), '{}'::jsonb)
    INTO changed
    FROM (
      SELECT message.topic,
             jsonb_agg(DISTINCT COALESCE(message.payload->>'table', '')) AS tables
        FROM realtime.messages AS message
       WHERE message.inserted_at >= now() - make_interval(secs => p_window_ms / 1000.0)
         AND message.extension = 'broadcast'
         AND message.event IN ('INSERT', 'UPDATE', 'DELETE')
         AND message.topic = ANY (readable)
       GROUP BY message.topic
    ) AS per_topic;
  RETURN changed;
END;
$$;

REVOKE ALL ON FUNCTION public.realtime_topic_tables_changed_since(text[], integer)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.realtime_topic_tables_changed_since(text[], integer)
  TO authenticated, service_role;
