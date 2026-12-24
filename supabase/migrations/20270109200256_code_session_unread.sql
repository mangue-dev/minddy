-- MIN-1300: a code agent conversation that ended is unread until its owner
-- opens it, on any of their devices.
--
-- `unread_since` is when the agent last handed the conversation back (it
-- finished, stopped on an error or asked something); null once its owner read
-- it or while a turn runs. A trigger sets it, so every path that records a
-- status counts: the desktop app, a runner, an automatic fix. Like the pin, it
-- is the owner's alone: the API never shows it to other members and
-- `broadcast_code_session` does not carry it. Reading leaves `updated_at` as
-- it was and tells the owner's other devices on their own topic.
--
-- Additive only: the previous release neither reads nor writes the column.
-- Conversations that ended before it read as read.

BEGIN;

ALTER TABLE public.code_sessions
  ADD COLUMN unread_since timestamptz;

CREATE FUNCTION public.code_sessions_mark_unread() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NEW.archived_at IS NOT NULL OR NEW.status = 'running' THEN
    NEW.unread_since := NULL;
  ELSIF OLD.status IN ('running', 'waiting_input') AND NEW.status <> OLD.status THEN
    NEW.unread_since := pg_catalog.now();
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.code_sessions_mark_unread() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER code_sessions_mark_unread
  BEFORE UPDATE OF status ON public.code_sessions
  FOR EACH ROW EXECUTE FUNCTION public.code_sessions_mark_unread();

CREATE FUNCTION public.broadcast_code_session_read() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM realtime.send(pg_catalog.jsonb_build_object(
    'operation', TG_OP, 'table', TG_TABLE_NAME, 'schema', 'public',
    'record', pg_catalog.jsonb_build_object('id', NEW.id, 'user_id', NEW.user_id),
    'old_record', NULL
  ), TG_OP, 'user:' || NEW.user_id, true);
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.broadcast_code_session_read() FROM PUBLIC, anon, authenticated;
-- A turn that starts clears it too, through the trigger above: that change is
-- broadcast with the status and does not name this column.
CREATE TRIGGER code_sessions_read_broadcast
  AFTER UPDATE OF unread_since ON public.code_sessions
  FOR EACH ROW WHEN (OLD.unread_since IS NOT NULL AND NEW.unread_since IS NULL)
  EXECUTE FUNCTION public.broadcast_code_session_read();

COMMIT;
