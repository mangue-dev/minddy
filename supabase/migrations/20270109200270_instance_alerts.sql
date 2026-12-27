-- Alerts about the instance's own server (MIN-1294): a full disk, a stopped
-- service, a missing backup. Administrators get one notification when a
-- measure leaves its normal range and one when it comes back.
--
-- `instance_alerts` holds one row per problem being watched. Several
-- processes of the app may evaluate at the same time, so each step is one
-- conditional write: the process whose UPDATE sets `alerted_at`, or whose
-- DELETE removes the alerted row, is the only one that sends the message.
-- The rows name a measure and dates, never content.
--
-- Additive only: the previous release neither reads the table and the column
-- nor produces the two notification types.

BEGIN;

CREATE TABLE public.instance_alerts (
  alert text PRIMARY KEY CONSTRAINT instance_alerts_alert_check CHECK (
    alert ~ '^(disk|memory|backup|archive|scheduler|agent|service:[A-Za-z0-9][A-Za-z0-9._-]{0,99})$'
  ),
  -- Since when every pass has found the problem.
  first_seen_at timestamptz NOT NULL,
  last_seen_at timestamptz NOT NULL,
  -- When administrators were told; null while the problem awaits confirmation.
  alerted_at timestamptz,
  -- Since when every pass has found an alerted measure back to normal.
  cleared_at timestamptz
);

ALTER TABLE public.instance_alerts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.instance_alerts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.instance_alerts TO service_role;

ALTER TABLE public.notifications ADD COLUMN instance_alert text;

ALTER TABLE public.notifications DROP CONSTRAINT notifications_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check CHECK (type = ANY (ARRAY[
  'assigned', 'mention', 'comment', 'agent_question', 'agent_failed',
  'feedback_new', 'pr_opened', 'page_mention', 'page_comment',
  'instance_config_changed', 'numo_message', 'smart_assign_batch',
  'invitation_accepted', 'invitation_declined',
  'instance_alert', 'instance_alert_resolved'
]::text[]));
-- An instance alert names its measure, and nothing else does.
ALTER TABLE public.notifications ADD CONSTRAINT notifications_instance_alert_check CHECK (
  (type IN ('instance_alert', 'instance_alert_resolved')) = (instance_alert IS NOT NULL)
);

COMMIT;
