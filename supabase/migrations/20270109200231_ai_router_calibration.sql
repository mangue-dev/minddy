-- MIN-1131: measure the Auto router.
--
-- 1. `ai_usage.routing_answer`: on the classifier's own `ai_routing` rows,
--    the probability it gave each tier, its confidence and the tier that ran.
--    Numbers and tier names written by the server, never the request. It is
--    what the routing rules are calibrated on.
-- 2. `get_ai_usage_stats`: the routing aggregates counted ledger rows, so a
--    Numo turn of five loop steps counted five times in "Tier chosen by" and
--    "Numo requests sorted". They now also count requests (one run each),
--    next to the calls. Every key the previous release reads keeps its shape.
--
-- Additive: the previous release neither writes nor reads the column, and
-- the server drops it from its insert when a database does not have it yet.

ALTER TABLE public.ai_usage
  ADD COLUMN IF NOT EXISTS routing_answer jsonb;

ALTER TABLE public.ai_usage DROP CONSTRAINT IF EXISTS ai_usage_routing_answer_check;
ALTER TABLE public.ai_usage
  ADD CONSTRAINT ai_usage_routing_answer_check
  CHECK (routing_answer IS NULL OR (jsonb_typeof(routing_answer) = 'object' AND feature = 'ai_routing'));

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
  -- A request is one run: every step of a Numo turn shares its run_id.
  by_tier as (
    select
      model_tier                                 as tier,
      count(*)                                   as calls,
      count(distinct run_id)                     as requests,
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
      count(*)                                   as calls,
      count(distinct run_id)                     as requests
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
