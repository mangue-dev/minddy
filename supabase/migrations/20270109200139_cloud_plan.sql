-- One paid plan, `cloud`, replaces `go` and `pro` (MIN-1040).
--
-- The storage scale gains its `cloud` row, and `effective_plan_id` reads a
-- stored `go` or `pro` as `cloud`, so an account that held one of them (an
-- administrator override today, there is no paying subscriber) gets the Cloud
-- quota at once.
--
-- The stored values are deliberately left as they are: the release deployed
-- before this migration does not know `cloud` and would read a rewritten
-- account as Free until the new code is live. The next release rewrites
-- `billing_accounts` and drops the `go` and `pro` quota rows.
BEGIN;

INSERT INTO public.plan_storage_quotas (plan_id, bytes) VALUES
  ('cloud', 107374182400)
ON CONFLICT (plan_id) DO UPDATE SET bytes = EXCLUDED.bytes;

CREATE OR REPLACE FUNCTION public.effective_plan_id(p_user uuid) RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select case when resolved.plan_id in ('go', 'pro') then 'cloud' else resolved.plan_id end
  from (
    select coalesce(
      (select a.admin_override_plan_id
         from public.billing_accounts a
        where a.user_id = p_user
          and a.admin_override_plan_id is not null
          and (a.admin_override_expires_at is null
               or a.admin_override_expires_at > now())),
      (select a.stripe_plan_id
         from public.billing_accounts a
        where a.user_id = p_user
          and a.stripe_plan_id is not null
          and a.stripe_subscription_status in ('active', 'trialing', 'past_due')),
      'free') as plan_id
  ) as resolved
$$;

COMMIT;
