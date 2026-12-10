-- MIN-1106: joining by invite link applied the link's role and settled the
-- person's pending email invitations as accepted, discarding the role they
-- carried. Someone invited as a Member who then opened a Reader link became
-- a Reader, and the inviter was never told. The join now keeps the stronger
-- of the two: the link's role, or the role of a live invitation whose
-- inviter may still invite (the owner, or a `member`, as acceptance checks).
-- The inviters of the settled invitations come back to the caller, which
-- tells them the invitation was accepted.
CREATE OR REPLACE FUNCTION public.join_project_by_invite_link(
  p_token_lookup text,
  p_user_id uuid,
  p_member_limit integer
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_link public.project_invite_links%ROWTYPE;
  v_owner_id uuid;
  v_used integer;
  v_role text;
  v_can_comment boolean;
  v_added_by uuid;
  v_invitation record;
  v_inviters uuid[];
BEGIN
  IF p_user_id IS NULL OR p_member_limit < 0 THEN
    RAISE EXCEPTION 'invalid_invite_link_input' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_link FROM public.project_invite_links
  WHERE token_lookup = p_token_lookup;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'invite_link_not_found' USING ERRCODE = 'P0002';
  END IF;

  SELECT owner_id INTO v_owner_id FROM public.projects
  WHERE id = v_link.project_id AND deleted_at IS NULL
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'invite_link_not_found' USING ERRCODE = 'P0002';
  END IF;

  IF v_owner_id = p_user_id OR EXISTS (
    SELECT 1 FROM public.project_members
    WHERE project_id = v_link.project_id AND user_id = p_user_id
  ) THEN
    RETURN pg_catalog.jsonb_build_object(
      'project_id', v_link.project_id, 'joined', false);
  END IF;

  IF p_member_limit IS NOT NULL THEN
    SELECT
      (SELECT count(*) FROM public.project_members WHERE project_id = v_link.project_id)
      +
      (SELECT count(*) FROM public.project_invitations
       WHERE project_id = v_link.project_id AND status = 'pending'
         AND expires_at > now()
         AND invited_user_id IS DISTINCT FROM p_user_id)
    INTO v_used;
    IF v_used >= p_member_limit THEN
      RAISE EXCEPTION 'member_limit_reached' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  -- No `added_by` from the link: whoever last changed it is not who shared it.
  v_role := v_link.role;
  v_can_comment := v_link.role = 'reader' AND v_link.can_comment;
  v_added_by := NULL;

  -- A live invitation from someone who may still invite: its role counts,
  -- and the strongest one names who brought the person in.
  SELECT i.role, i.can_comment, i.invited_by INTO v_invitation
    FROM public.project_invitations i
   WHERE i.project_id = v_link.project_id
     AND i.invited_user_id = p_user_id
     AND i.status = 'pending'
     AND i.expires_at > now()
     AND (i.invited_by = v_owner_id OR EXISTS (
           SELECT 1 FROM public.project_members m
            WHERE m.project_id = i.project_id AND m.user_id = i.invited_by
              AND m.role = 'member'))
   ORDER BY (i.role = 'member') DESC, (i.role = 'reader' AND i.can_comment) DESC, i.created_at
   LIMIT 1;
  IF FOUND THEN
    v_added_by := v_invitation.invited_by;
    IF v_invitation.role = 'member' THEN
      v_role := 'member';
      v_can_comment := false;
    ELSIF v_role = 'reader' THEN
      v_can_comment := v_can_comment OR v_invitation.can_comment;
    END IF;
  END IF;

  INSERT INTO public.project_members (project_id, user_id, role, can_comment, added_by)
  VALUES (v_link.project_id, p_user_id, v_role, v_can_comment, v_added_by)
  ON CONFLICT (project_id, user_id) DO NOTHING;

  WITH settled AS (
    UPDATE public.project_invitations
    SET status = 'accepted', responded_at = now(), updated_at = now(),
      invited_email = NULL, invited_email_ciphertext = NULL,
      invited_email_blind_index = NULL
    WHERE project_id = v_link.project_id
      AND invited_user_id = p_user_id
      AND status = 'pending'
    RETURNING invited_by
  )
  SELECT coalesce(array_agg(DISTINCT invited_by), '{}') INTO v_inviters
    FROM settled WHERE invited_by IS NOT NULL;

  RETURN pg_catalog.jsonb_build_object(
    'project_id', v_link.project_id, 'joined', true,
    'inviters', to_jsonb(v_inviters));
END;
$$;

REVOKE ALL ON FUNCTION public.join_project_by_invite_link(text, uuid, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.join_project_by_invite_link(text, uuid, integer)
  TO service_role;
