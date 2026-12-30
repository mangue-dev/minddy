-- MIN-1277: a project keeps secrets, for its owner and the people they choose.
--
-- Access is given to all of a project's secrets at once
-- (`project_secret_access`), never to one of them. The owner always has it and
-- alone changes that list. With it, a member writes and a reader only reads.
-- The row hangs from the membership: leaving the project takes the access
-- away, and joining again does not bring it back.
--
-- `project_secrets.details` (name, note, file name) and
-- `project_secret_values.value` hold envelopes sealed by the application under
-- the project's key. There is no clear form, whatever the state of the
-- project's content encryption: the checks refuse anything but an envelope.
-- The value sits in its own table so that listing secrets never reads one.
-- `revision` counts the values written: 0 is a secret an agent has announced
-- and not filled yet.
--
-- `project_secret_events` says who created, filled, replaced and read each
-- secret. Reading a value writes its event in the same transaction.
--
-- Nothing is broadcast: a message on the project's topic would tell people
-- without access that a secret exists.
--
-- Additive only: the previous release neither reads nor writes any of it.

BEGIN;

CREATE TABLE public.project_secrets (
  id uuid PRIMARY KEY,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  details text NOT NULL,
  revision integer NOT NULL DEFAULT 0 CHECK (revision >= 0),
  value_bytes integer CHECK (value_bytes BETWEEN 1 AND 262144),
  value_is_text boolean,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT project_secrets_details_sealed CHECK (
    char_length(details) <= 20000
    AND COALESCE((details::jsonb->>'keyVersion')::integer > 0 AND details::jsonb ? 'tag', false)
  ),
  CONSTRAINT project_secrets_value_state CHECK (
    (revision = 0) = (value_bytes IS NULL) AND (value_bytes IS NULL) = (value_is_text IS NULL)
  )
);
CREATE INDEX project_secrets_project_idx ON public.project_secrets (project_id, created_at);
CREATE INDEX project_secrets_created_by_idx ON public.project_secrets (created_by);

CREATE TABLE public.project_secret_values (
  secret_id uuid PRIMARY KEY REFERENCES public.project_secrets(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  value text NOT NULL,
  CONSTRAINT project_secret_values_sealed CHECK (
    char_length(value) <= 400000
    AND COALESCE((value::jsonb->>'keyVersion')::integer > 0 AND value::jsonb ? 'tag', false)
  )
);
CREATE INDEX project_secret_values_project_idx ON public.project_secret_values (project_id);

CREATE TABLE public.project_secret_access (
  project_id uuid NOT NULL,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, user_id),
  FOREIGN KEY (project_id, user_id)
    REFERENCES public.project_members(project_id, user_id) ON DELETE CASCADE
);

CREATE TABLE public.project_secret_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  secret_id uuid NOT NULL REFERENCES public.project_secrets(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  action text NOT NULL CHECK (action IN ('created', 'filled', 'replaced', 'read')),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  api_key_id uuid REFERENCES public.api_keys(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX project_secret_events_secret_idx
  ON public.project_secret_events (secret_id, created_at DESC);
CREATE INDEX project_secret_events_project_idx ON public.project_secret_events (project_id);
CREATE INDEX project_secret_events_actor_idx ON public.project_secret_events (actor_id);
CREATE INDEX project_secret_events_api_key_idx
  ON public.project_secret_events (api_key_id) WHERE api_key_id IS NOT NULL;

-- Server only: the functions below and the API check the caller's access.
ALTER TABLE public.project_secrets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_secret_values ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_secret_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_secret_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.project_secrets, public.project_secret_values,
  public.project_secret_access, public.project_secret_events
  FROM PUBLIC, anon, authenticated, service_role;
-- The server lists secrets, people and events. Every write, and every read of a
-- value, goes through a function that checks the access again.
GRANT SELECT ON TABLE public.project_secrets, public.project_secret_access,
  public.project_secret_events TO service_role;

-- What the actor may do with the project's secrets, or an error that does not
-- say whether the project or the secret exists. The project row is locked, so a
-- member being removed (`remove_project_member_guarded`) is either still one or
-- already gone, never in between.
CREATE FUNCTION public.assert_project_secret_actor(p_project_id uuid, p_actor_id uuid, p_write boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_owner_id uuid;
  v_role text;
BEGIN
  SELECT owner_id INTO v_owner_id FROM public.projects
  WHERE id = p_project_id AND deleted_at IS NULL FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'project_secret_not_found' USING ERRCODE = 'P0002';
  END IF;
  IF v_owner_id = p_actor_id THEN
    RETURN;
  END IF;
  SELECT member.role INTO v_role
  FROM public.project_secret_access AS allowed
  JOIN public.project_members AS member
    ON member.project_id = allowed.project_id AND member.user_id = allowed.user_id
  WHERE allowed.project_id = p_project_id AND allowed.user_id = p_actor_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'project_secret_not_found' USING ERRCODE = 'P0002';
  END IF;
  IF p_write AND v_role IS DISTINCT FROM 'member' THEN
    RAISE EXCEPTION 'project_secret_read_only' USING ERRCODE = '42501';
  END IF;
END;
$$;

-- With a value, the secret is complete at once; without one, it waits for it.
CREATE FUNCTION public.create_project_secret(
  p_project_id uuid, p_actor_id uuid, p_secret_id uuid, p_details text,
  p_value text DEFAULT NULL, p_value_bytes integer DEFAULT NULL, p_value_is_text boolean DEFAULT NULL,
  p_api_key_id uuid DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM public.assert_project_secret_actor(p_project_id, p_actor_id, true);
  -- One creation at a time per project, so the count below holds.
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('project-secrets:' || p_project_id::text, 1277));
  IF (SELECT count(*) FROM public.project_secrets WHERE project_id = p_project_id) >= 100 THEN
    RAISE EXCEPTION 'project_secret_limit_reached' USING ERRCODE = '54000';
  END IF;
  INSERT INTO public.project_secrets
    (id, project_id, details, revision, value_bytes, value_is_text, created_by)
  VALUES (p_secret_id, p_project_id, p_details,
    CASE WHEN p_value IS NULL THEN 0 ELSE 1 END, p_value_bytes, p_value_is_text, p_actor_id);
  IF p_value IS NOT NULL THEN
    INSERT INTO public.project_secret_values (secret_id, project_id, value)
    VALUES (p_secret_id, p_project_id, p_value);
  END IF;
  INSERT INTO public.project_secret_events (secret_id, project_id, action, actor_id, api_key_id)
  VALUES (p_secret_id, p_project_id, 'created', p_actor_id, p_api_key_id);
END;
$$;

-- Writes a value over the revision that was read. `p_details` comes with it when
-- the file name changes, over the details that were read.
CREATE FUNCTION public.write_project_secret_value(
  p_project_id uuid, p_actor_id uuid, p_secret_id uuid, p_expected_revision integer,
  p_value text, p_value_bytes integer, p_value_is_text boolean,
  p_details text DEFAULT NULL, p_expected_details text DEFAULT NULL, p_api_key_id uuid DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_revision integer;
  v_details text;
BEGIN
  PERFORM public.assert_project_secret_actor(p_project_id, p_actor_id, true);
  SELECT revision, details INTO v_revision, v_details FROM public.project_secrets
  WHERE id = p_secret_id AND project_id = p_project_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'project_secret_not_found' USING ERRCODE = 'P0002';
  END IF;
  IF v_revision IS DISTINCT FROM p_expected_revision
    OR (p_details IS NOT NULL AND v_details IS DISTINCT FROM p_expected_details) THEN
    RAISE EXCEPTION 'project_secret_stale' USING ERRCODE = '40001';
  END IF;
  UPDATE public.project_secrets SET revision = v_revision + 1, value_bytes = p_value_bytes,
    value_is_text = p_value_is_text, details = COALESCE(p_details, details), updated_at = now()
  WHERE id = p_secret_id;
  INSERT INTO public.project_secret_values (secret_id, project_id, value)
  VALUES (p_secret_id, p_project_id, p_value)
  ON CONFLICT (secret_id) DO UPDATE SET value = EXCLUDED.value;
  INSERT INTO public.project_secret_events (secret_id, project_id, action, actor_id, api_key_id)
  VALUES (p_secret_id, p_project_id, CASE WHEN v_revision = 0 THEN 'filled' ELSE 'replaced' END,
    p_actor_id, p_api_key_id);
END;
$$;

CREATE FUNCTION public.update_project_secret_details(
  p_project_id uuid, p_actor_id uuid, p_secret_id uuid, p_details text, p_expected_details text
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_details text;
BEGIN
  PERFORM public.assert_project_secret_actor(p_project_id, p_actor_id, true);
  SELECT details INTO v_details FROM public.project_secrets
  WHERE id = p_secret_id AND project_id = p_project_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'project_secret_not_found' USING ERRCODE = 'P0002';
  END IF;
  IF v_details IS DISTINCT FROM p_expected_details THEN
    RAISE EXCEPTION 'project_secret_stale' USING ERRCODE = '40001';
  END IF;
  UPDATE public.project_secrets SET details = p_details, updated_at = now() WHERE id = p_secret_id;
END;
$$;

-- The only way to a value: it leaves with the record of who read it.
CREATE FUNCTION public.read_project_secret_value(p_project_id uuid, p_actor_id uuid, p_secret_id uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_value text;
BEGIN
  PERFORM public.assert_project_secret_actor(p_project_id, p_actor_id, false);
  SELECT value INTO v_value FROM public.project_secret_values
  WHERE secret_id = p_secret_id AND project_id = p_project_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'project_secret_not_found' USING ERRCODE = 'P0002';
  END IF;
  INSERT INTO public.project_secret_events (secret_id, project_id, action, actor_id)
  VALUES (p_secret_id, p_project_id, 'read', p_actor_id);
  RETURN v_value;
END;
$$;

CREATE FUNCTION public.delete_project_secret(p_project_id uuid, p_actor_id uuid, p_secret_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM public.assert_project_secret_actor(p_project_id, p_actor_id, true);
  DELETE FROM public.project_secrets WHERE id = p_secret_id AND project_id = p_project_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'project_secret_not_found' USING ERRCODE = 'P0002';
  END IF;
END;
$$;

CREATE FUNCTION public.set_project_secret_access(
  p_project_id uuid, p_actor_id uuid, p_user_id uuid, p_allowed boolean
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM 1 FROM public.projects
  WHERE id = p_project_id AND owner_id = p_actor_id AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'project_secret_owner_only' USING ERRCODE = '42501';
  END IF;
  IF p_allowed THEN
    PERFORM 1 FROM public.project_members WHERE project_id = p_project_id AND user_id = p_user_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'project_secret_not_a_member' USING ERRCODE = 'P0002';
    END IF;
    INSERT INTO public.project_secret_access (project_id, user_id)
    VALUES (p_project_id, p_user_id) ON CONFLICT DO NOTHING;
  ELSE
    DELETE FROM public.project_secret_access WHERE project_id = p_project_id AND user_id = p_user_id;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION
  public.assert_project_secret_actor(uuid, uuid, boolean),
  public.create_project_secret(uuid, uuid, uuid, text, text, integer, boolean, uuid),
  public.write_project_secret_value(uuid, uuid, uuid, integer, text, integer, boolean, text, text, uuid),
  public.update_project_secret_details(uuid, uuid, uuid, text, text),
  public.read_project_secret_value(uuid, uuid, uuid),
  public.delete_project_secret(uuid, uuid, uuid),
  public.set_project_secret_access(uuid, uuid, uuid, boolean)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION
  public.create_project_secret(uuid, uuid, uuid, text, text, integer, boolean, uuid),
  public.write_project_secret_value(uuid, uuid, uuid, integer, text, integer, boolean, text, text, uuid),
  public.update_project_secret_details(uuid, uuid, uuid, text, text),
  public.read_project_secret_value(uuid, uuid, uuid),
  public.delete_project_secret(uuid, uuid, uuid),
  public.set_project_secret_access(uuid, uuid, uuid, boolean)
  TO service_role;

COMMIT;
