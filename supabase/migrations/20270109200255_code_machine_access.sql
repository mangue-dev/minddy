-- MIN-1275: access rules of code agent machines and conversations.
--
-- 1. A machine that has been shared once keeps its owner's MCP access limited
--    to one project at a time. `code_runner_credentials.shared_at` records the
--    first share and is never cleared: only pairing the machine again, which
--    makes a new credential, starts over. An owner's grant for a shared
--    machine names its project and no share, and every grant a machine's CLIs
--    get now names that machine (`machine_id`), so removing it revokes them.
-- 2. A machine's shares in a project end with its owner's write access there:
--    on removal, on leaving, and on becoming a Reader.
-- 3. A pull request shares its conversations through an issue of their own
--    project only, and a deleted conversation is not readable.
-- 4. A signed-in client selects the few columns it uses on `code_sessions`,
--    and nothing on `code_session_events`: the API returns both.
-- 5. A personal conversation is broadcast to its owner alone.
--
-- Compatible with the previous release: it reads content through the service
-- role, its clients select only granted columns, and it writes grants whose
-- three share columns are all set or all null, which the new check accepts.

BEGIN;

ALTER TABLE public.code_runner_credentials ADD COLUMN shared_at timestamptz;
UPDATE public.code_runner_credentials c SET shared_at = pg_catalog.now()
WHERE EXISTS (
  SELECT 1 FROM public.code_device_shares s
  WHERE s.user_id = c.user_id AND s.device_id = c.device_id
);

ALTER TABLE public.oauth_grants
  ADD COLUMN machine_id uuid,
  DROP CONSTRAINT oauth_grants_shared_device_check,
  ADD CONSTRAINT oauth_grants_shared_device_check CHECK (
    (shared_device_user_id IS NULL) = (shared_device_id IS NULL)
    AND (shared_device_user_id IS NULL OR project_id IS NOT NULL)
  );
CREATE INDEX oauth_grants_machine_idx ON public.oauth_grants (user_id, machine_id)
  WHERE machine_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.update_project_member_role_guarded(
  p_project_id uuid,
  p_actor_id uuid,
  p_user_id uuid,
  p_role text,
  p_can_comment boolean
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_owner_id uuid;
  v_member public.project_members%ROWTYPE;
  v_can_comment boolean;
  v_unassigned integer := 0;
BEGIN
  IF p_role IS NULL OR p_role NOT IN ('member', 'reader') THEN
    RAISE EXCEPTION 'invalid_member_role' USING ERRCODE = '22023';
  END IF;
  v_owner_id := public.guard_project_actor(p_project_id, p_actor_id, true);
  IF p_user_id = v_owner_id THEN
    RAISE EXCEPTION 'member_is_owner' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_member FROM public.project_members
  WHERE project_id = p_project_id AND user_id = p_user_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'member_not_found' USING ERRCODE = 'P0002';
  END IF;

  -- The comment option is reader-only. Becoming a reader starts without it
  -- unless this change grants it; staying a reader keeps it unless changed.
  v_can_comment := CASE
    WHEN p_role <> 'reader' THEN false
    WHEN p_can_comment IS NOT NULL THEN p_can_comment
    WHEN v_member.role = 'reader' THEN v_member.can_comment
    ELSE false
  END;

  IF v_member.role = p_role AND v_member.can_comment = v_can_comment THEN
    RETURN pg_catalog.jsonb_build_object(
      'role', p_role, 'can_comment', v_can_comment, 'unassigned', 0);
  END IF;

  UPDATE public.project_members
  SET role = p_role, can_comment = v_can_comment
  WHERE project_id = p_project_id AND user_id = p_user_id;

  IF p_role = 'reader' AND v_member.role <> 'reader' THEN
    UPDATE public.issues
    SET assignee_id = NULL
    WHERE project_id = p_project_id
      AND assignee_id = p_user_id
      AND deleted_at IS NULL
      AND status IN ('triage', 'backlog', 'todo', 'in_progress', 'in_review');
    GET DIAGNOSTICS v_unassigned = ROW_COUNT;

    UPDATE public.objectives
    SET lead_user_id = NULL
    WHERE project_id = p_project_id
      AND lead_user_id = p_user_id;

    -- A reader cannot read the link, but kept the one they could read as a
    -- member. Retiring it makes the next read create a new one.
    DELETE FROM public.project_invite_links WHERE project_id = p_project_id;

    -- A Reader cannot invite: their pending invitations could never be
    -- accepted, yet would hold guest slots for 30 days.
    UPDATE public.project_invitations
    SET status = 'cancelled', responded_at = now(), invited_email = NULL,
        invited_email_ciphertext = NULL, invited_email_blind_index = NULL
    WHERE project_id = p_project_id AND invited_by = p_user_id AND status = 'pending';

    -- Sharing a machine needs write access: a Reader's machines stop serving
    -- the project, and the grants made for its conversations go with them.
    DELETE FROM public.code_device_shares
    WHERE project_id = p_project_id AND user_id = p_user_id;
  END IF;

  INSERT INTO public.project_permission_events (
    project_id, actor_id, target_user_id, kind,
    old_role, new_role, old_can_comment, new_can_comment
  ) VALUES (
    p_project_id, p_actor_id, p_user_id, 'role_changed',
    v_member.role, p_role, v_member.can_comment, v_can_comment
  );

  RETURN pg_catalog.jsonb_build_object(
    'role', p_role, 'can_comment', v_can_comment, 'unassigned', v_unassigned);
END;
$$;

CREATE OR REPLACE FUNCTION public.remove_project_member_guarded(
  p_project_id uuid,
  p_actor_id uuid,
  p_user_id uuid
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_owner_id uuid;
  v_unassigned integer := 0;
BEGIN
  SELECT owner_id INTO v_owner_id
  FROM public.projects
  WHERE id = p_project_id AND deleted_at IS NULL
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'project_not_found' USING ERRCODE = 'P0002';
  END IF;
  IF p_user_id = v_owner_id THEN
    RAISE EXCEPTION 'member_is_owner' USING ERRCODE = '42501';
  END IF;
  -- The owner removes anyone; anyone else removes only themselves.
  IF p_actor_id <> v_owner_id AND p_actor_id <> p_user_id THEN
    RAISE EXCEPTION 'owner_only' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.project_members
  WHERE project_id = p_project_id AND user_id = p_user_id;
  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object('removed', false, 'unassigned', 0);
  END IF;

  UPDATE public.issues
  SET assignee_id = NULL
  WHERE project_id = p_project_id
    AND assignee_id = p_user_id
    AND deleted_at IS NULL
    AND status IN ('triage', 'backlog', 'todo', 'in_progress', 'in_review');
  GET DIAGNOSTICS v_unassigned = ROW_COUNT;

  UPDATE public.objectives
  SET lead_user_id = NULL
  WHERE project_id = p_project_id
    AND lead_user_id = p_user_id;

  DELETE FROM public.project_invite_links WHERE project_id = p_project_id;

  -- Their pending invitations could never be accepted any more.
  UPDATE public.project_invitations
  SET status = 'cancelled', responded_at = now(), invited_email = NULL,
      invited_email_ciphertext = NULL, invited_email_blind_index = NULL
  WHERE project_id = p_project_id AND invited_by = p_user_id AND status = 'pending';

  -- Their machines stop serving the project for good: joining it again does
  -- not share them again.
  DELETE FROM public.code_device_shares
  WHERE project_id = p_project_id AND user_id = p_user_id;

  RETURN pg_catalog.jsonb_build_object('removed', true, 'unassigned', v_unassigned);
END;
$$;

-- `code_sessions.project_id` is qualified: `issues` has a column of that name.
ALTER POLICY code_sessions_select ON public.code_sessions
  USING (
    archived_at IS NULL
    AND public.can_access_project(project_id)
    AND (
      user_id = (SELECT auth.uid())
      OR issue_id IS NOT NULL
      OR EXISTS (
        SELECT 1
        FROM public.pull_request_issues l
        JOIN public.issues i ON i.id = l.issue_id
        WHERE l.pull_request_id = code_sessions.pull_request_id
          AND i.project_id = code_sessions.project_id
          AND i.deleted_at IS NULL
      )
    )
  );

REVOKE SELECT ON public.code_session_events FROM authenticated;
REVOKE SELECT ON public.code_sessions FROM authenticated;
GRANT SELECT (id, user_id, project_id, issue_id, pull_request_id, origin, title, archived_at)
  ON public.code_sessions TO authenticated;

CREATE OR REPLACE FUNCTION public.broadcast_code_session() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_row public.code_sessions%ROWTYPE := COALESCE(NEW, OLD);
  v_before jsonb := NULL;
  v_title_changed boolean := false;
  v_shared boolean := v_row.issue_id IS NOT NULL;
  v_message jsonb;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    v_before := pg_catalog.jsonb_build_object(
      'id', OLD.id, 'issue_id', OLD.issue_id, 'pull_request_id', OLD.pull_request_id,
      'status', OLD.status, 'model', OLD.model, 'effort', OLD.effort,
      'updated_at', OLD.updated_at, 'heartbeat_at', OLD.heartbeat_at, 'archived_at', OLD.archived_at
    );
    v_title_changed := OLD.title IS DISTINCT FROM NEW.title;
    -- Leaving its issue: the project's lists drop it on this last event.
    v_shared := v_shared OR OLD.issue_id IS NOT NULL;
  END IF;
  IF NOT v_shared AND v_row.pull_request_id IS NOT NULL THEN
    v_shared := EXISTS (
      SELECT 1
      FROM public.pull_request_issues l
      JOIN public.issues i ON i.id = l.issue_id
      WHERE l.pull_request_id = v_row.pull_request_id
        AND i.project_id = v_row.project_id
        AND i.deleted_at IS NULL
    );
  END IF;
  v_message := pg_catalog.jsonb_build_object(
    'operation', TG_OP, 'table', TG_TABLE_NAME, 'schema', 'public',
    'record', pg_catalog.jsonb_build_object(
      'id', v_row.id, 'project_id', v_row.project_id, 'issue_id', v_row.issue_id,
      'user_id', v_row.user_id, 'pull_request_id', v_row.pull_request_id,
      'status', v_row.status, 'model', v_row.model, 'effort', v_row.effort,
      'updated_at', v_row.updated_at, 'heartbeat_at', v_row.heartbeat_at,
      'archived_at', v_row.archived_at, 'title_changed', v_title_changed
    ),
    'old_record', v_before
  );
  -- One topic only: its owner hears the project's too.
  PERFORM realtime.send(v_message, TG_OP,
    CASE WHEN v_shared THEN 'project:' || v_row.project_id ELSE 'user:' || v_row.user_id END, true);
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.broadcast_code_session() FROM PUBLIC, anon, authenticated;

COMMIT;
