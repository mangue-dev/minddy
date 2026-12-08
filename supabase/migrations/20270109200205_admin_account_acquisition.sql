-- MIN-1093: support sees how an account heard about minddy.
--
-- The optional first-run answer is kept in the account's user metadata
-- (`acquisition_source`, and `acquisition_source_detail` for "Other"),
-- whatever the analytics cookie choice. The exact account lookup returns
-- those two keys and nothing else from the metadata, so the minimisation of
-- 20270109200030 holds. The return type grows, hence the drop.
DROP FUNCTION IF EXISTS public.get_admin_account(text, uuid);

CREATE FUNCTION public.get_admin_account(p_email text DEFAULT NULL, p_user_id uuid DEFAULT NULL)
RETURNS TABLE(
  user_id uuid,
  email text,
  name text,
  is_internal boolean,
  email_confirmed boolean,
  acquisition_source text,
  acquisition_source_detail text
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT u.id, u.email::text,
    coalesce(nullif(btrim(u.raw_user_meta_data->>'display_name'), ''),
             nullif(btrim(u.raw_user_meta_data->>'full_name'), ''),
             nullif(btrim(u.raw_user_meta_data->>'name'), '')),
    coalesce(u.raw_app_meta_data->>'internal', '') = 'true',
    u.email_confirmed_at IS NOT NULL,
    nullif(btrim(u.raw_user_meta_data->>'acquisition_source'), ''),
    nullif(btrim(u.raw_user_meta_data->>'acquisition_source_detail'), '')
  FROM auth.users u
  WHERE u.deleted_at IS NULL
    AND ((p_user_id IS NULL AND nullif(btrim(p_email), '') IS NOT NULL
          AND lower(u.email) = lower(btrim(p_email)))
      OR (p_email IS NULL AND p_user_id IS NOT NULL AND u.id = p_user_id))
  ORDER BY u.id
  LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.get_admin_account(text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_account(text, uuid) TO service_role;
