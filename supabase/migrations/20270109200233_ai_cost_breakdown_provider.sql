-- MIN-852: a self-hosted instance can share an OpenRouter key, an OpenAI key
-- or both. The admin Costs tab splits spending per provider and says how many
-- calls have no cost (the price of the model is unknown) or a cost minddy
-- computed from the tokens rather than one the provider returned.
-- The return type changes, so the function is dropped and created again; the
-- previous release ignores the new columns and sums the extra rows.
DROP FUNCTION IF EXISTS public.get_ai_cost_breakdown(timestamptz, timestamptz, text);

CREATE FUNCTION public.get_ai_cost_breakdown(
  p_since timestamptz,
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
  WHERE a.created_at >= p_since
    AND a.created_at < p_until
    -- Bounded: the screen never asks for more than two 365-day windows.
    AND p_since >= now() - interval '731 days'
  GROUP BY 1, 2, 3, 4, 5
  ORDER BY 1;
$$;
REVOKE ALL ON FUNCTION public.get_ai_cost_breakdown(timestamptz, timestamptz, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_ai_cost_breakdown(timestamptz, timestamptz, text) TO service_role;
