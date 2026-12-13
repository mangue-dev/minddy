-- MIN-864: usage plans of a self-hosted instance. An administrator defines
-- plans (a name and a monthly cap in dollars, or no access at all) and gives
-- one to an account; the plan caps what the account spends on the instance
-- AI. The plans themselves are instance configuration, kept in `app_config`
-- (encrypted with the system scope like every other row there). This table
-- only says which plan an account has.
--
-- A row whose `plan_id` is null records that the account is unlimited on
-- purpose, so the plan given to new accounts never applies to it later. An
-- account without a row has not been decided: it is unlimited unless a plan
-- for new accounts was set before the account was created.
--
-- `plan_id` names a plan of `app_config`, so it carries no foreign key: the
-- server clears the rows of a plan it deletes.
CREATE TABLE IF NOT EXISTS public.instance_usage_plan_members (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id uuid,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  assigned_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_instance_usage_plan_members_plan
  ON public.instance_usage_plan_members (plan_id);

-- Only the server reads and writes it, with the service key.
ALTER TABLE public.instance_usage_plan_members ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.instance_usage_plan_members FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.instance_usage_plan_members TO service_role;

-- How many accounts each plan has, for the admin list. Counted here so the
-- read never pages through the rows.
CREATE OR REPLACE FUNCTION public.count_instance_usage_plan_members()
RETURNS TABLE(plan_id uuid, members bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT m.plan_id, count(*)
  FROM public.instance_usage_plan_members m
  WHERE m.plan_id IS NOT NULL
  GROUP BY m.plan_id;
$$;
REVOKE ALL ON FUNCTION public.count_instance_usage_plan_members() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.count_instance_usage_plan_members() TO service_role;

-- The cost breakdown of `get_ai_cost_breakdown`, limited to the accounts of
-- one usage plan (`p_usage_plan` = its id) or to the accounts without one
-- (`none`). It follows the plans as they are now: an account that changed
-- plan brings its earlier spending with it.
CREATE OR REPLACE FUNCTION public.get_ai_cost_breakdown_for_usage_plan(
  p_since timestamptz,
  p_usage_plan text,
  p_until timestamptz DEFAULT now(),
  p_tz text DEFAULT 'UTC'
)
RETURNS TABLE(
  day date,
  feature text,
  model text,
  key_mode text,
  provider text,
  cost_usd numeric,
  calls bigint,
  prompt_tokens bigint,
  completion_tokens bigint,
  cached_tokens bigint,
  unknown_cost_calls bigint,
  computed_cost_calls bigint
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT
    (a.created_at AT TIME ZONE p_tz)::date,
    a.feature,
    coalesce(a.model, ''),
    a.key_mode,
    coalesce(a.provider, ''),
    coalesce(sum(a.cost), 0),
    count(*),
    coalesce(sum(a.prompt_tokens), 0),
    coalesce(sum(a.completion_tokens), 0),
    coalesce(sum(a.cached_tokens), 0),
    count(*) FILTER (WHERE a.cost IS NULL),
    count(*) FILTER (WHERE a.cost IS NOT NULL AND a.estimated)
  FROM public.ai_usage a
  LEFT JOIN public.instance_usage_plan_members m ON m.user_id = a.user_id
  WHERE a.created_at >= p_since
    AND a.created_at < p_until
    -- Bounded like `get_ai_cost_breakdown`: two 365-day windows at most.
    AND p_since >= now() - interval '731 days'
    AND CASE
      WHEN p_usage_plan = 'none' THEN m.plan_id IS NULL
      ELSE m.plan_id::text = p_usage_plan
    END
  GROUP BY 1, 2, 3, 4, 5
  ORDER BY 1;
$$;
REVOKE ALL ON FUNCTION public.get_ai_cost_breakdown_for_usage_plan(timestamptz, text, timestamptz, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_ai_cost_breakdown_for_usage_plan(timestamptz, text, timestamptz, text)
  TO service_role;
