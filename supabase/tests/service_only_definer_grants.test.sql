-- MIN-1106: SECURITY DEFINER functions that only the service client calls
-- stay out of reach of `anon` and `authenticated`, including on a database
-- built from the squashed baseline. Run against an isolated database with the
-- migrations applied; it only reads the catalog.
BEGIN;

DO $$
DECLARE
  leaked text;
BEGIN
  SELECT string_agg(format('%s (%s)', p.oid::regprocedure, r.role), ', ')
  INTO leaked
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  CROSS JOIN (VALUES ('anon'), ('authenticated')) AS r(role)
  WHERE n.nspname = 'public'
    AND p.proname = ANY (ARRAY[
      'account_storage_bytes', 'attachment_object_owners',
      'claim_feedback_post_for_review', 'claim_feedback_posts_for_review',
      'claim_forge_mention', 'effective_plan_id', 'get_admin_user_totals',
      'get_ai_cost_daily', 'get_ai_run_calls', 'get_ai_run_spend',
      'get_ai_usage_stats', 'get_user_usage_history', 'get_user_usage_since',
      'merge_feedback_posts', 'next_issue_number', 'next_issue_numbers',
      'orphan_attachment_objects', 'purge_dormant_feedback_identities',
      'reconcile_objective_status', 'undo_feedback_merge'
    ])
    AND has_function_privilege(r.role, p.oid, 'EXECUTE');
  IF leaked IS NOT NULL THEN
    RAISE EXCEPTION 'service-only definers executable by client roles: %', leaked;
  END IF;
END;
$$;

ROLLBACK;
