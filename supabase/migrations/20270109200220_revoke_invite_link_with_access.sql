-- MIN-1106: revoking someone's access also revokes the invite link they knew.
--
-- The invite link is a standing capability: whoever knows its token joins with
-- the role it grants. A member who leaves, is removed or becomes a reader
-- could otherwise come back through the link they read earlier, or leave and
-- rejoin as a member through a link whose role was raised since. Each of
-- those changes now deletes the project's link row; the next read by the
-- owner or a member creates a new token (lib/server/invite-link.ts).
--
-- Removal also runs the cleanup a demotion already runs: the person's open
-- issues are unassigned (enforce_issue_cycle then takes them out of their
-- cycle) and their objective leads are cleared, so a former member's cycle no
-- longer lists the project's issues.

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

  RETURN pg_catalog.jsonb_build_object('removed', true, 'unassigned', v_unassigned);
END;
$$;

REVOKE ALL ON FUNCTION public.remove_project_member_guarded(uuid, uuid, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.remove_project_member_guarded(uuid, uuid, uuid)
  TO service_role;
REVOKE ALL ON FUNCTION public.update_project_member_role_guarded(
  uuid, uuid, uuid, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_project_member_role_guarded(
  uuid, uuid, uuid, text, boolean) TO service_role;
