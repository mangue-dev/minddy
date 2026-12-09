-- MIN-1105: members invite, a project invite link, and answers told to the
-- inviter.
--
-- Additive for the previous release: the invitation RPCs keep their
-- signatures and accept more actors than before, the notification check
-- accepts two more types, and the invite link table is new.

-- 1. Members invite. Readers still cannot: `guard_project_actor` without
-- `p_owner_only` admits the owner and members whose role is `member`.
-- Both bodies are unchanged except for that argument.

CREATE OR REPLACE FUNCTION public.create_project_invitation_guarded(
  p_project_id uuid,
  p_actor_id uuid,
  p_invited_email text,
  p_invited_user_id uuid DEFAULT NULL,
  p_member_limit integer DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_owner_id uuid;
  v_used integer;
  v_invitation public.project_invitations%ROWTYPE;
BEGIN
  IF p_member_limit IS NOT NULL AND p_member_limit < 0 THEN
    RAISE EXCEPTION 'member_limit_invalid' USING ERRCODE = '22023';
  END IF;

  v_owner_id := public.guard_project_actor(p_project_id, p_actor_id, false);

  IF p_invited_user_id = v_owner_id THEN
    RAISE EXCEPTION 'invitation_already_owner' USING ERRCODE = '23505';
  END IF;

  IF p_invited_user_id IS NOT NULL
     AND EXISTS (
       SELECT 1
       FROM public.project_members
       WHERE project_id = p_project_id
         AND user_id = p_invited_user_id
     ) THEN
    RAISE EXCEPTION 'invitation_already_member' USING ERRCODE = '23505';
  END IF;

  DELETE FROM public.project_invitations
  WHERE project_id = p_project_id
    AND invited_email = p_invited_email
    AND status = 'pending'
    AND expires_at <= now();

  IF p_member_limit IS NOT NULL THEN
    SELECT
      (SELECT count(*) FROM public.project_members WHERE project_id = p_project_id)
      +
      (SELECT count(*)
       FROM public.project_invitations
       WHERE project_id = p_project_id
         AND status = 'pending'
         AND expires_at > now())
    INTO v_used;

    IF v_used >= p_member_limit THEN
      RAISE EXCEPTION 'member_limit_reached' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  INSERT INTO public.project_invitations (
    project_id,
    invited_email,
    invited_user_id,
    invited_by,
    status
  )
  VALUES (
    p_project_id,
    p_invited_email,
    p_invited_user_id,
    p_actor_id,
    'pending'
  )
  RETURNING * INTO v_invitation;

  RETURN to_jsonb(v_invitation);
END;
$function$;

CREATE OR REPLACE FUNCTION public.create_project_invitation_encrypted_guarded(
  p_id uuid,
  p_project_id uuid,
  p_actor_id uuid,
  p_legacy_email text,
  p_email_ciphertext text,
  p_email_blind_index text,
  p_encryption_version integer,
  p_token_digest text,
  p_invited_user_id uuid DEFAULT NULL,
  p_member_limit integer DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_owner_id uuid;
  v_used integer;
  v_invitation public.project_invitations%ROWTYPE;
BEGIN
  IF p_id IS NULL OR p_project_id IS NULL OR p_actor_id IS NULL
     OR p_encryption_version IS NULL OR p_encryption_version < 1
     OR length(p_email_ciphertext) < 1
     OR length(p_email_blind_index) <> 64
     OR p_token_digest IS NULL
     OR p_token_digest !~ '^sha256:[0-9a-f]{64}$'
     OR p_member_limit < 0 THEN
    RAISE EXCEPTION 'invalid_invitation_input' USING ERRCODE = '22023';
  END IF;

  v_owner_id := public.guard_project_actor(p_project_id, p_actor_id, false);

  IF p_invited_user_id = v_owner_id THEN
    RAISE EXCEPTION 'invitation_already_owner' USING ERRCODE = '23505';
  END IF;

  IF p_invited_user_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.project_members
    WHERE project_id = p_project_id AND user_id = p_invited_user_id
  ) THEN
    RAISE EXCEPTION 'invitation_already_member' USING ERRCODE = '23505';
  END IF;

  DELETE FROM public.project_invitations
  WHERE project_id = p_project_id
    AND status = 'pending' AND expires_at <= now()
    AND (invited_email_blind_index = p_email_blind_index
      OR (p_legacy_email IS NOT NULL AND invited_email = p_legacy_email));

  IF EXISTS (
    SELECT 1 FROM public.project_invitations
    WHERE project_id = p_project_id AND status = 'pending'
      AND (invited_email_blind_index = p_email_blind_index
        OR (p_legacy_email IS NOT NULL AND invited_email = p_legacy_email))
  ) THEN
    RAISE EXCEPTION 'invitation_already_pending' USING ERRCODE = '23505';
  END IF;

  IF p_member_limit IS NOT NULL THEN
    SELECT
      (SELECT count(*) FROM public.project_members WHERE project_id = p_project_id)
      +
      (SELECT count(*) FROM public.project_invitations
       WHERE project_id = p_project_id AND status = 'pending'
         AND expires_at > now())
    INTO v_used;

    IF v_used >= p_member_limit THEN
      RAISE EXCEPTION 'member_limit_reached' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  INSERT INTO public.project_invitations (
    id, project_id, invited_email, invited_email_ciphertext,
    invited_email_blind_index, encryption_version,
    invited_user_id, invited_by, status, token
  ) VALUES (
    p_id, p_project_id, NULL, p_email_ciphertext,
    p_email_blind_index, p_encryption_version,
    p_invited_user_id, p_actor_id, 'pending', p_token_digest
  ) RETURNING * INTO v_invitation;

  RETURN pg_catalog.jsonb_build_object(
    'id', v_invitation.id,
    'project_id', v_invitation.project_id,
    'status', v_invitation.status,
    'created_at', v_invitation.created_at
  );
END;
$function$;

-- 2. Acceptance trusts an invitation whose author may still invite: the
-- owner, or a member with the `member` role. An invitation from someone who
-- has since left or become a reader is refused, as one from a former owner
-- already was.
CREATE OR REPLACE FUNCTION public.accept_project_invitation_guarded(
  p_invitation_id uuid,
  p_user_id uuid
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_invitation public.project_invitations%ROWTYPE;
BEGIN
  SELECT * INTO v_invitation FROM public.project_invitations
  WHERE id = p_invitation_id
  FOR UPDATE;
  IF NOT FOUND OR v_invitation.status <> 'pending'
     OR v_invitation.expires_at <= now()
     OR v_invitation.invited_user_id IS DISTINCT FROM p_user_id THEN
    RAISE EXCEPTION 'invitation_not_found' USING ERRCODE = 'P0002';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.projects
    WHERE id = v_invitation.project_id
      AND deleted_at IS NULL
      AND (
        owner_id = v_invitation.invited_by
        OR EXISTS (
          SELECT 1 FROM public.project_members
          WHERE project_id = v_invitation.project_id
            AND user_id = v_invitation.invited_by
            AND role = 'member'
        )
      )
  ) THEN
    RAISE EXCEPTION 'invitation_not_for_you' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.project_members (project_id, user_id, role, can_comment, added_by)
  VALUES (v_invitation.project_id, p_user_id, v_invitation.role,
    v_invitation.role = 'reader' AND v_invitation.can_comment, v_invitation.invited_by)
  ON CONFLICT (project_id, user_id) DO NOTHING;

  UPDATE public.project_invitations
  SET status = 'accepted', responded_at = now(), updated_at = now()
  WHERE id = p_invitation_id;

  RETURN v_invitation.project_id;
END;
$$;

-- 3. The person who invited learns the answer.
ALTER TABLE public.notifications DROP CONSTRAINT notifications_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check CHECK (type = ANY (ARRAY[
  'assigned', 'mention', 'comment', 'agent_question', 'agent_failed',
  'feedback_new', 'pr_opened', 'page_mention', 'page_comment',
  'instance_config_changed', 'numo_message', 'smart_assign_batch',
  'invitation_accepted', 'invitation_declined'
]::text[]));

-- 4. One invite link per project. Anyone holding it may join, signed in, with
-- the role it grants; the owner and members can change that role or replace
-- the link. `token` is sealed when content encryption is enabled, and
-- `token_lookup` (its SHA-256 digest) finds the row from a link without it.
CREATE TABLE public.project_invite_links (
  project_id uuid PRIMARY KEY REFERENCES public.projects(id) ON DELETE CASCADE,
  token text NOT NULL,
  token_lookup text NOT NULL,
  role text NOT NULL DEFAULT 'member',
  can_comment boolean NOT NULL DEFAULT false,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  rotated_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT project_invite_links_role_check CHECK (role IN ('member', 'reader')),
  CONSTRAINT project_invite_links_comment_check CHECK (role = 'reader' OR NOT can_comment),
  CONSTRAINT project_invite_links_lookup_check CHECK (token_lookup ~ '^sha256:[0-9a-f]{64}$')
);

CREATE UNIQUE INDEX project_invite_links_token_lookup
  ON public.project_invite_links (token_lookup);

ALTER TABLE public.project_invite_links ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.project_invite_links FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_invite_links TO service_role;

-- Joining through the link: the project is locked, then the same slots are
-- counted as for an email invitation, so the link never goes past the
-- owner's guest limit. An existing membership is never changed, and the
-- person's pending email invitations to the project are settled as accepted.
CREATE FUNCTION public.join_project_by_invite_link(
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

  -- No `added_by`: whoever last changed the link is not who shared it.
  INSERT INTO public.project_members (project_id, user_id, role, can_comment, added_by)
  VALUES (v_link.project_id, p_user_id, v_link.role,
    v_link.role = 'reader' AND v_link.can_comment, NULL)
  ON CONFLICT (project_id, user_id) DO NOTHING;

  UPDATE public.project_invitations
  SET status = 'accepted', responded_at = now(), updated_at = now(),
    invited_email = NULL, invited_email_ciphertext = NULL,
    invited_email_blind_index = NULL
  WHERE project_id = v_link.project_id
    AND invited_user_id = p_user_id
    AND status = 'pending';

  RETURN pg_catalog.jsonb_build_object(
    'project_id', v_link.project_id, 'joined', true);
END;
$$;

REVOKE ALL ON FUNCTION public.join_project_by_invite_link(text, uuid, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.join_project_by_invite_link(text, uuid, integer)
  TO service_role;
