-- MIN-1106: invitations follow the authority of whoever sent them.
--
-- Since MIN-1105 Members invite too, and acceptance requires the inviter to
-- still be the owner or a Member. Leaving, removal and demotion to Reader now
-- cancel that person's pending invitations in the same transaction (they
-- could never be accepted, yet held guest slots and showed a Join button
-- that always failed). An ownership transfer re-attributes only the former
-- owner's invitations, so the Members who sent the others keep managing them.

CREATE OR REPLACE FUNCTION public.transfer_project_ownership_guarded(
  p_project_id uuid,
  p_actor_id uuid,
  p_new_owner_id uuid
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_owner_id uuid;
  v_target public.project_members%ROWTYPE;
  v_disabled integer := 0;
BEGIN
  v_owner_id := public.guard_project_actor(p_project_id, p_actor_id, true);
  IF p_new_owner_id IS NULL OR p_new_owner_id = v_owner_id THEN
    RAISE EXCEPTION 'transfer_target_invalid' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_target FROM public.project_members
  WHERE project_id = p_project_id AND user_id = p_new_owner_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'member_not_found' USING ERRCODE = 'P0002';
  END IF;
  IF v_target.role <> 'member' THEN
    RAISE EXCEPTION 'transfer_target_not_member' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.project_members
  WHERE project_id = p_project_id AND user_id = p_new_owner_id;

  PERFORM pg_catalog.set_config('minddy.project_owner_transfer', p_project_id::text, true);
  -- The storage-owner trigger moves the project's bytes and refuses the
  -- transfer when the new owner's quota cannot hold them.
  UPDATE public.projects SET owner_id = p_new_owner_id WHERE id = p_project_id;
  PERFORM pg_catalog.set_config('minddy.project_owner_transfer', '', true);

  INSERT INTO public.project_members (project_id, user_id, role, can_comment, added_by)
  VALUES (p_project_id, v_owner_id, 'member', false, p_new_owner_id);

  -- Routines run as and are paid by their owner, who must be the project
  -- owner. The former owner's routines stop instead of moving spending.
  UPDATE public.agent_routines
  SET enabled = false
  WHERE project_id = p_project_id
    AND owner_id = v_owner_id
    AND enabled
    AND deleted_at IS NULL;
  GET DIAGNOSTICS v_disabled = ROW_COUNT;

  -- The former owner stays a Member, so every pending invitation remains
  -- valid. Only the former owner's own invitations move to the new owner;
  -- the ones Members sent stay theirs to list, cancel and resend (MIN-1106).
  UPDATE public.project_invitations
  SET invited_by = p_new_owner_id, updated_at = now()
  WHERE project_id = p_project_id AND status = 'pending'
    AND invited_by = v_owner_id;

  INSERT INTO public.project_permission_events (
    project_id, actor_id, target_user_id, kind, old_role, new_role
  ) VALUES (
    p_project_id, p_actor_id, p_new_owner_id, 'ownership_transferred', 'member', 'owner'
  );

  RETURN pg_catalog.jsonb_build_object(
    'owner_id', p_new_owner_id, 'disabled_routines', v_disabled);
END;
$$;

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

  RETURN pg_catalog.jsonb_build_object('removed', true, 'unassigned', v_unassigned);
END;
$$;
