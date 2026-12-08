-- MIN-1097: the Auto router. Every text call runs the model of a task tier
-- (light, standard, complex), and the ledger records which tier and how it
-- was decided: fixed by the call type (`task`), classified by the decision
-- model (`model`), or by the rule-based fallback (`heuristic`). The router's
-- own classification calls bill under a new feature, `ai_routing`.
--
-- Additive only: the previous release writes neither column nor the new
-- feature, and reads none of them. Rows written before stay without a tier.

BEGIN;

ALTER TABLE public.ai_usage
  ADD COLUMN IF NOT EXISTS model_tier text,
  ADD COLUMN IF NOT EXISTS routed_by text;

ALTER TABLE public.ai_usage DROP CONSTRAINT IF EXISTS ai_usage_model_tier_check;
ALTER TABLE public.ai_usage
  ADD CONSTRAINT ai_usage_model_tier_check
  CHECK (model_tier IS NULL OR model_tier = ANY (ARRAY['light'::text, 'standard'::text, 'complex'::text]));

ALTER TABLE public.ai_usage DROP CONSTRAINT IF EXISTS ai_usage_routed_by_check;
ALTER TABLE public.ai_usage
  ADD CONSTRAINT ai_usage_routed_by_check
  CHECK (routed_by IS NULL OR routed_by = ANY (ARRAY['task'::text, 'model'::text, 'heuristic'::text]));

ALTER TABLE public.ai_usage DROP CONSTRAINT IF EXISTS ai_usage_feature_check;
ALTER TABLE public.ai_usage
  ADD CONSTRAINT ai_usage_feature_check CHECK ((feature = ANY (ARRAY['numo_chat'::text, 'numo_comment'::text, 'dictation'::text, 'transcription'::text, 'smart_assign'::text, 'smart_fill'::text, 'feedback_classify'::text, 'feedback_analyze'::text, 'embedding'::text, 'agent_code'::text, 'sandbox_compute'::text, 'web_search'::text, 'pr_review'::text, 'import_map'::text, 'landing_demo'::text, 'brief_split'::text, 'feedback_voice'::text, 'routine_code'::text, 'routine_compute'::text, 'jev_decision'::text, 'smart_triage'::text, 'jev_shadow'::text, 'faq_ask'::text, 'issue_embedding'::text, 'issue_relation'::text, 'issue_search'::text, 'numo_wake'::text, 'numo_home_brief'::text, 'merge_message'::text, 'ai_routing'::text])));

-- The admin overview gains the routing view: calls and spend per tier, the
-- models each tier ran, and how the tier of each call was decided. Every
-- key the previous release reads keeps its shape.
CREATE OR REPLACE FUNCTION public.get_ai_usage_stats(
  p_since timestamptz DEFAULT (now() - '30 days'::interval)
) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = 'public' AS $$
  with evts as (
    select * from public.ai_usage where created_at >= p_since
  ),
  -- one record per run (a run_id always belongs to a single feature)
  runs as (
    select
      run_id,
      max(feature)                       as feature,
      sum(coalesce(cost, 0))             as run_cost,
      count(*)                           as run_calls,
      sum(coalesce(total_tokens, 0))     as run_tokens,
      min(created_at)                    as first_at,
      max(model)                         as model
    from evts
    group by run_id
  ),
  totals as (
    select
      coalesce(sum(coalesce(cost, 0)), 0)         as cost,
      count(*)                                    as calls,
      count(distinct run_id)                      as runs,
      coalesce(sum(coalesce(total_tokens, 0)), 0) as tokens
    from evts
  ),
  by_feature as (
    select
      f.feature,
      f.cost,
      f.calls,
      f.tokens,
      rr.runs,
      case when rr.runs > 0  then f.cost / rr.runs  else 0 end as avg_cost_per_run,
      case when f.calls > 0  then f.cost / f.calls  else 0 end as avg_cost_per_call
    from (
      select
        feature,
        coalesce(sum(coalesce(cost, 0)), 0)         as cost,
        count(*)                                    as calls,
        coalesce(sum(coalesce(total_tokens, 0)), 0) as tokens
      from evts
      group by feature
    ) f
    join (
      select feature, count(*) as runs from runs group by feature
    ) rr on rr.feature = f.feature
  ),
  routed as (
    select * from evts where model_tier is not null
  ),
  by_tier as (
    select
      model_tier                                 as tier,
      count(*)                                   as calls,
      coalesce(sum(coalesce(cost, 0)), 0)        as cost
    from routed
    group by model_tier
  ),
  by_tier_model as (
    select
      model_tier                                 as tier,
      coalesce(model, '')                        as model,
      count(*)                                   as calls,
      coalesce(sum(coalesce(cost, 0)), 0)        as cost
    from routed
    group by model_tier, coalesce(model, '')
  ),
  by_routing as (
    select
      routed_by,
      model_tier                                 as tier,
      count(*)                                   as calls
    from routed
    where routed_by is not null
    group by routed_by, model_tier
  ),
  routing_cost as (
    select
      count(*)                                   as calls,
      coalesce(sum(coalesce(cost, 0)), 0)        as cost
    from evts
    where feature = 'ai_routing'
  )
  select jsonb_build_object(
    'since', p_since,
    'totals', (select to_jsonb(t) from totals t),
    'by_feature', coalesce(
      (select jsonb_agg(to_jsonb(bf) order by bf.cost desc) from by_feature bf),
      '[]'::jsonb
    ),
    'recent_runs', coalesce(
      (select jsonb_agg(
                jsonb_build_object(
                  'run_id', run_id, 'feature', feature, 'cost', run_cost,
                  'calls', run_calls, 'tokens', run_tokens,
                  'first_at', first_at, 'model', model
                ) order by first_at desc
              )
       from (select * from runs order by first_at desc limit 50) r),
      '[]'::jsonb
    ),
    'routing', jsonb_build_object(
      'by_tier', coalesce((select jsonb_agg(to_jsonb(bt) order by bt.tier) from by_tier bt), '[]'::jsonb),
      'by_model', coalesce(
        (select jsonb_agg(to_jsonb(bm) order by bm.tier, bm.calls desc) from by_tier_model bm),
        '[]'::jsonb
      ),
      'by_method', coalesce(
        (select jsonb_agg(to_jsonb(br) order by br.routed_by, br.tier) from by_routing br),
        '[]'::jsonb
      ),
      'classifier', (select to_jsonb(rc) from routing_cost rc)
    )
  );
$$;

REVOKE ALL ON FUNCTION public.get_ai_usage_stats(timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_ai_usage_stats(timestamptz) TO service_role;

-- A member's spend per task tier over the usage window, for the simplified
-- split of the usage page. Same bounds as `get_user_usage_daily`: account
-- attribution, platform keys only, exact window. Model ids never leave here.
CREATE OR REPLACE FUNCTION public.get_user_usage_by_tier(
  p_user_id uuid,
  p_since timestamptz,
  p_until timestamptz
) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = 'public' AS $$
  SELECT COALESCE(jsonb_agg(to_jsonb(t) ORDER BY t.tier), '[]'::jsonb)
  FROM (
    SELECT u.model_tier AS tier, sum(COALESCE(u.cost, 0)) AS cost
    FROM public.ai_usage AS u
    WHERE u.user_id = p_user_id
      AND u.key_mode = 'platform'
      AND u.model_tier IS NOT NULL
      AND u.created_at >= p_since
      AND u.created_at < p_until
    GROUP BY u.model_tier
  ) AS t;
$$;

REVOKE ALL ON FUNCTION public.get_user_usage_by_tier(uuid, timestamptz, timestamptz)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_usage_by_tier(uuid, timestamptz, timestamptz)
  TO service_role;

COMMIT;
