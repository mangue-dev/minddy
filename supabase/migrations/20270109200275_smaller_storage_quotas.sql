-- MIN-1394: less storage included in the plans, 500 MB on Free and 10 GB on
-- Cloud.
--
-- Cloud included 100 GB, the size of the whole disk of the production server:
-- one full account would have filled it. No account is above the new limits.
-- One that were would keep everything it stores; only new files are refused.
--
-- `lib/billing-plans.ts` shows the same numbers, and its test compares the two.
-- A self-hosted instance reads `instance_storage_policy` instead and keeps no
-- quota. The `go` and `pro` rows are left alone: `effective_plan_id` reads both
-- plans as `cloud`, so nothing looks them up.
INSERT INTO public.plan_storage_quotas (plan_id, bytes) VALUES
  ('free', 524288000),
  ('cloud', 10737418240)
ON CONFLICT (plan_id) DO UPDATE SET bytes = EXCLUDED.bytes;
