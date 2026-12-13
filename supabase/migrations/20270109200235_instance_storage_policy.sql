-- MIN-1157: the storage quota of an instance that sells no plan.
--
-- The quota functions gave every account without a billing account the Free
-- plan's 1 GiB, on every edition. A self-hosted instance sells no plan and
-- shows no quota, so its accounts hit a limit nobody had chosen or could see.
--
-- The database does not know its edition, and `app_config` rows are
-- encrypted, so SQL cannot read the instance's configuration there. This
-- singleton table says it in plain text. Without a row (minddy Cloud) the
-- plan quotas apply, as before. With a row the instance sells no plan, and
-- every account's limit is `account_quota_bytes`; NULL means no limit. A
-- self-hosted server inserts the row at start (`lib/server/instance-storage-policy.ts`)
-- and never overwrites one that exists.
--
-- Compatible with the previous release: the functions keep their names and
-- signatures, and a database without the row behaves as before.

CREATE TABLE IF NOT EXISTS public.instance_storage_policy (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  account_quota_bytes bigint CHECK (account_quota_bytes IS NULL OR account_quota_bytes >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Only the server reads and writes it, with the service key.
ALTER TABLE public.instance_storage_policy ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.instance_storage_policy FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.instance_storage_policy TO service_role;

-- The bytes an account may store, or NULL for no limit.
CREATE OR REPLACE FUNCTION public.account_storage_limit_bytes(p_user uuid)
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE
    WHEN EXISTS (SELECT 1 FROM public.instance_storage_policy)
      THEN (SELECT policy.account_quota_bytes FROM public.instance_storage_policy AS policy)
    ELSE COALESCE(
      (SELECT quota.bytes FROM public.plan_storage_quotas AS quota
        WHERE quota.plan_id = public.effective_plan_id(p_user)),
      (SELECT quota.bytes FROM public.plan_storage_quotas AS quota
        WHERE quota.plan_id = 'free'),
      0)
  END
$$;

-- Reached only through the SECURITY DEFINER checks below, which run as their
-- owner: no client role needs it.
REVOKE ALL ON FUNCTION public.account_storage_limit_bytes(uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.account_storage_limit_bytes(uuid) TO service_role;

-- The Storage policies' check (through `storage_quota_ok` and
-- `project_storage_quota_ok`, which keep their grants to `authenticated`).
CREATE OR REPLACE FUNCTION public.storage_quota_ok_for(p_user uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p_user IS NOT NULL
     AND (usage.limit_bytes IS NULL OR usage.used_bytes < usage.limit_bytes)
  FROM (
    SELECT
      public.account_storage_bytes(p_user) AS used_bytes,
      public.account_storage_limit_bytes(p_user) AS limit_bytes
  ) AS usage
$$;

REVOKE ALL ON FUNCTION public.storage_quota_ok_for(uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.storage_quota_ok_for(uuid) TO service_role;

-- The server's check before a write, and the Storage trigger's (through
-- `project_storage_quota_allows`).
CREATE OR REPLACE FUNCTION public.account_storage_quota_allows(
  p_user uuid,
  p_additional_bytes bigint
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(
    p_user IS NOT NULL
    AND p_additional_bytes IS NOT NULL
    AND p_additional_bytes >= 0
    AND (
      usage.limit_bytes IS NULL
      OR (usage.used_bytes <= usage.limit_bytes
          AND p_additional_bytes <= usage.limit_bytes - usage.used_bytes)
    ),
    false
  )
  FROM (
    SELECT
      public.account_storage_bytes(p_user) AS used_bytes,
      public.account_storage_limit_bytes(p_user) AS limit_bytes
  ) AS usage
$$;

REVOKE ALL ON FUNCTION public.account_storage_quota_allows(uuid, bigint)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.account_storage_quota_allows(uuid, bigint)
  TO service_role;
