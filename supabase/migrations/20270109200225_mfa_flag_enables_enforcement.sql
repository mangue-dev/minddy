-- MIN-1106: only the `app_metadata.mfa_enabled` flag turns 2FA on.
--
-- POST /api/account/mfa sets the flag after a fresh primary sign-in, then
-- issues the recovery codes. Enforcement used to start as soon as a verified
-- factor existed, and GoTrue lets an AAL1 session verify the first factor of
-- an account: a stolen session could enroll one and lock the owner out, with
-- no recovery code. A verified factor without the flag is now an enrollment
-- waiting for its activation, and AAL1 stays enough until then. An AAL2
-- session is still accepted then, since activation itself runs at AAL2.
--
-- Accounts that already have a verified factor and no flag keep their current
-- enforcement: the flag is set for them below.

CREATE OR REPLACE FUNCTION public.mfa_aal_ok_for_user(
  p_user uuid,
  p_session uuid,
  p_aal text,
  p_amr jsonb
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
#variable_conflict use_column
DECLARE
  v_flagged boolean;
  v_factor boolean;
BEGIN
  SELECT
    COALESCE(account.raw_app_meta_data @> '{"mfa_enabled":true}'::jsonb, false),
    EXISTS (
      SELECT 1
      FROM auth.mfa_factors AS factor
      WHERE factor.user_id = account.id
        AND factor.status = 'verified'
    )
  INTO v_flagged, v_factor
  FROM auth.users AS account
  WHERE account.id = p_user;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  -- A flag without a verified factor is an inconsistent enrollment. Do not
  -- accept either assurance level until the account is repaired.
  IF v_flagged AND NOT v_factor THEN
    RETURN false;
  END IF;

  -- Without the flag, AAL1 stays enough: a verified factor is an enrollment
  -- waiting for its activation.
  IF NOT v_flagged AND COALESCE(p_aal, '') = 'aal1' THEN
    RETURN true;
  END IF;

  IF NOT v_factor THEN
    RETURN false;
  END IF;

  RETURN COALESCE(p_aal, '') = 'aal2'
    AND EXISTS (
      SELECT 1
      FROM auth.sessions AS session
      JOIN auth.mfa_factors AS factor
        ON factor.id = session.factor_id
       AND factor.user_id = session.user_id
       AND factor.status = 'verified'
      JOIN auth.mfa_amr_claims AS live_amr
        ON live_amr.session_id = session.id
       AND live_amr.authentication_method = CASE factor.factor_type::text
         WHEN 'totp' THEN 'totp'
         WHEN 'phone' THEN 'mfa/phone'
         WHEN 'webauthn' THEN 'mfa/webauthn'
       END
      JOIN public.auth_mfa_amr_epochs AS live_epoch
        ON live_epoch.session_id = live_amr.session_id
       AND live_epoch.authentication_method =
           live_amr.authentication_method
      CROSS JOIN LATERAL pg_catalog.jsonb_array_elements(
        CASE
          WHEN pg_catalog.jsonb_typeof(p_amr) = 'array' THEN p_amr
          ELSE '[]'::jsonb
        END
      ) AS signed_amr(value)
      WHERE session.id = p_session
        AND session.user_id = p_user
        AND COALESCE(session.aal::text, 'aal1') = 'aal2'
        AND pg_catalog.jsonb_typeof(signed_amr.value) = 'object'
        AND signed_amr.value ->> 'method' =
            live_amr.authentication_method
        AND signed_amr.value -> 'timestamp' = pg_catalog.to_jsonb(
          live_epoch.epoch
        )
        AND pg_catalog.floor(
              EXTRACT(epoch FROM live_amr.updated_at)
            )::bigint = live_epoch.epoch
    );
END;
$$;

UPDATE auth.users AS account
SET raw_app_meta_data =
  COALESCE(account.raw_app_meta_data, '{}'::jsonb) || '{"mfa_enabled":true}'::jsonb
WHERE NOT COALESCE(account.raw_app_meta_data @> '{"mfa_enabled":true}'::jsonb, false)
  AND EXISTS (
    SELECT 1
    FROM auth.mfa_factors AS factor
    WHERE factor.user_id = account.id
      AND factor.status = 'verified'
  );

REVOKE ALL ON FUNCTION public.mfa_aal_ok_for_user(uuid, uuid, text, jsonb)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.mfa_aal_ok_for_user(uuid, uuid, text, jsonb)
  TO service_role;
