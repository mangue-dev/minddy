-- MIN-1217: product emails (onboarding, usage alerts, announcements).
--
-- `product_email_deliveries` records each product email the server sent, or
-- is sending. A row is claimed BEFORE the email leaves: the unique
-- `(user_id, dedupe_key)` keeps two overlapping runs from sending the same
-- email twice, and the frequency caps of usage alerts count these rows. A
-- send that fails deletes its claim, so a later run can try again.
--
-- The table holds no content: the kind of email (`onboarding_welcome`,
-- `usage_limit`, `announcement`), its category and a key such as
-- `announcement:<id>` or `usage_limit:<period start>`.
CREATE TABLE IF NOT EXISTS public.product_email_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('onboarding', 'alerts', 'announcements')),
  kind text NOT NULL CHECK (char_length(kind) BETWEEN 1 AND 64),
  dedupe_key text NOT NULL CHECK (char_length(dedupe_key) BETWEEN 1 AND 200),
  sent_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT product_email_deliveries_dedupe_key UNIQUE (user_id, dedupe_key)
);

CREATE INDEX IF NOT EXISTS idx_product_email_deliveries_user_category
  ON public.product_email_deliveries (user_id, category, sent_at DESC);

-- Only the server reads and writes it, with the service key.
ALTER TABLE public.product_email_deliveries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.product_email_deliveries FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.product_email_deliveries TO service_role;

-- The accounts the onboarding email is due for: signed up in the window,
-- with an address they confirmed and that no flag marks as unproven, not
-- opted out of onboarding email, and not sent that email yet. For each, the
-- live projects they reach, the tickets they created themselves, and the
-- latest project they can write in (owner or `member`), where the email
-- points them to their first ticket.
CREATE OR REPLACE FUNCTION public.product_email_onboarding_candidates(
  p_signed_up_after timestamptz,
  p_signed_up_before timestamptz,
  p_limit integer DEFAULT 100
)
RETURNS TABLE(
  user_id uuid,
  email text,
  locale text,
  project_count bigint,
  created_issue_count bigint,
  writable_project_id uuid
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  WITH candidates AS (
    SELECT u.id, u.email::text AS email, u.raw_user_meta_data->>'locale' AS locale
    FROM auth.users u
    WHERE u.deleted_at IS NULL
      AND u.created_at > p_signed_up_after
      AND u.created_at <= p_signed_up_before
      AND u.email IS NOT NULL
      AND u.email_confirmed_at IS NOT NULL
      AND (u.banned_until IS NULL OR u.banned_until <= pg_catalog.now())
      AND COALESCE(u.raw_app_meta_data->>'address_unverified', '') <> 'true'
      AND COALESCE(u.raw_user_meta_data->>'email_onboarding', '') <> 'false'
      AND NOT EXISTS (
        SELECT 1 FROM public.product_email_deliveries d
        WHERE d.user_id = u.id AND d.dedupe_key = 'onboarding:welcome'
      )
    ORDER BY u.created_at
    LIMIT LEAST(GREATEST(COALESCE(p_limit, 100), 1), 500)
  ),
  reachable AS (
    SELECT c.id AS user_id, p.id AS project_id, p.created_at, true AS writable
    FROM candidates c
    JOIN public.projects p ON p.owner_id = c.id AND p.deleted_at IS NULL
    UNION
    SELECT c.id, p.id, p.created_at, m.role = 'member'
    FROM candidates c
    JOIN public.project_members m ON m.user_id = c.id
    JOIN public.projects p ON p.id = m.project_id AND p.deleted_at IS NULL
  )
  SELECT
    c.id,
    c.email,
    c.locale,
    (SELECT count(DISTINCT r.project_id) FROM reachable r WHERE r.user_id = c.id),
    (SELECT count(*) FROM public.issues i
      JOIN public.projects p ON p.id = i.project_id AND p.deleted_at IS NULL
      WHERE i.created_by = c.id AND i.deleted_at IS NULL),
    (SELECT r.project_id FROM reachable r
      WHERE r.user_id = c.id AND r.writable
      ORDER BY r.created_at DESC LIMIT 1)
  FROM candidates c;
$$;
REVOKE ALL ON FUNCTION public.product_email_onboarding_candidates(timestamptz, timestamptz, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.product_email_onboarding_candidates(timestamptz, timestamptz, integer) TO service_role;

-- The accounts subscribed to announcements, a page at a time (keyset on the
-- id), without the ones already sent this announcement.
CREATE OR REPLACE FUNCTION public.product_email_announcement_recipients(
  p_dedupe_key text,
  p_after uuid DEFAULT NULL,
  p_limit integer DEFAULT 200
)
RETURNS TABLE(user_id uuid, email text, locale text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT u.id, u.email::text, u.raw_user_meta_data->>'locale'
  FROM auth.users u
  WHERE u.deleted_at IS NULL
    AND u.email IS NOT NULL
    AND u.email_confirmed_at IS NOT NULL
    AND (u.banned_until IS NULL OR u.banned_until <= pg_catalog.now())
    AND COALESCE(u.raw_app_meta_data->>'address_unverified', '') <> 'true'
    AND COALESCE(u.raw_user_meta_data->>'email_announcements', '') <> 'false'
    AND (p_after IS NULL OR u.id > p_after)
    AND NOT EXISTS (
      SELECT 1 FROM public.product_email_deliveries d
      WHERE d.user_id = u.id AND d.dedupe_key = p_dedupe_key
    )
  ORDER BY u.id
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 200), 1), 500);
$$;
REVOKE ALL ON FUNCTION public.product_email_announcement_recipients(text, uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.product_email_announcement_recipients(text, uuid, integer) TO service_role;
