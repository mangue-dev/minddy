-- MIN-1106: the squashed baseline comes from pg_dump, which writes function
-- ACLs relative to `acldefault()`. For a function that was service-only in the
-- source database it writes `REVOKE ALL ... FROM PUBLIC` and `GRANT ALL ... TO
-- service_role`, and nothing about `anon` or `authenticated`.
--
-- Replayed on a new Supabase stack (a self-hosted install, a branch database),
-- the default privileges recorded at the end of the baseline already give
-- `anon` and `authenticated` EXECUTE on every function at CREATE time, and the
-- dumped `REVOKE ... FROM PUBLIC` does not take those grants away. These
-- SECURITY DEFINER functions were then callable through /rest/v1/rpc by any
-- holder of the public anon key, which bypasses RLS on feedback, usage and
-- admin data. 20270106091000_initial_data.sql fixed the same pitfall for
-- tables; this does it for functions.
--
-- Every caller in the application uses the service client, and the functions
-- called from SQL (`effective_plan_id`, `account_storage_bytes`,
-- `reconcile_objective_status`) are only reached through other SECURITY
-- DEFINER functions, which run as their owner. On a database that kept its
-- historical ACLs (production, preview) this migration changes nothing.
-- Every overload of each name is covered, and a name that a later migration
-- dropped is skipped.

DO $$
DECLARE
  fn regprocedure;
BEGIN
  FOR fn IN
    SELECT p.oid::regprocedure
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = ANY (ARRAY[
        'account_storage_bytes',
        'attachment_object_owners',
        'claim_agent_run',
        'claim_feedback_post_for_review',
        'claim_feedback_posts_for_review',
        'claim_forge_mention',
        'effective_plan_id',
        'get_admin_user_totals',
        'get_admin_users_overview',
        'get_agent_quota_usage',
        'get_ai_cost_daily',
        'get_ai_run_calls',
        'get_ai_run_spend',
        'get_ai_usage_stats',
        'get_user_usage_history',
        'get_user_usage_since',
        'merge_feedback_posts',
        'next_issue_number',
        'next_issue_numbers',
        'orphan_attachment_objects',
        'purge_dormant_feedback_identities',
        'reconcile_objective_status',
        'undo_feedback_merge'
      ])
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', fn);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', fn);
  END LOOP;
END;
$$;
