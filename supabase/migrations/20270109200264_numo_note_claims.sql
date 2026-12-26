-- Notes Numo sends on its own, counted by kind (MIN-1354). The urgent ones had
-- a daily cap; Home no longer sums the journal up, so two more kinds reach the
-- inbox and each gets a count of its own:
--
-- * `awaited`: a permission Numo needs, or a result the user waits for;
-- * `budget`: the AI budget will not last, said once per usage period.
--
-- `claim_numo_note` counts and inserts under a per-user lock, as
-- `claim_numo_urgent_note` does. That one stays for the release that still
-- calls it, and now counts its own kind only.

ALTER TABLE public.numo_urgent_note_claims
  ADD COLUMN kind text NOT NULL DEFAULT 'urgent'
    CONSTRAINT numo_urgent_note_claims_kind CHECK (kind IN ('urgent', 'awaited', 'budget'));

CREATE FUNCTION public.claim_numo_note(
  p_user_id uuid,
  p_turn_id uuid,
  p_kind text,
  p_limit integer,
  p_since timestamptz
) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_count integer;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('numo_urgent_note:' || p_user_id::text, 0));
  SELECT count(*) INTO v_count
  FROM public.numo_urgent_note_claims
  WHERE user_id = p_user_id AND kind = p_kind AND created_at >= p_since;
  IF v_count >= p_limit THEN
    RETURN false;
  END IF;
  INSERT INTO public.numo_urgent_note_claims (user_id, numo_turn_id, kind)
  VALUES (p_user_id, p_turn_id, p_kind);
  RETURN true;
END;
$$;

ALTER FUNCTION public.claim_numo_note(uuid, uuid, text, integer, timestamptz) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.claim_numo_note(uuid, uuid, text, integer, timestamptz)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_numo_note(uuid, uuid, text, integer, timestamptz) TO service_role;

CREATE OR REPLACE FUNCTION public.claim_numo_urgent_note(
  p_user_id uuid,
  p_turn_id uuid,
  p_limit integer
) RETURNS boolean
LANGUAGE sql SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.claim_numo_note(p_user_id, p_turn_id, 'urgent', p_limit, now() - interval '24 hours');
$$;
