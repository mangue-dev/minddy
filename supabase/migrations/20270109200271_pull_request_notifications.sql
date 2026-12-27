-- What happens to a pull request after it opens (MIN-1341): a review is
-- requested, it is approved or sent back with changes, it is merged, or its
-- CI fails. `pr_reviewed` and `pr_merged` were dropped in 20270109200122 once
-- nothing produced them; reviews now have one type per outcome.
--
-- Additive only: the previous release never produces these types.

ALTER TABLE public.notifications DROP CONSTRAINT notifications_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check CHECK (type = ANY (ARRAY[
  'assigned', 'mention', 'comment', 'agent_question', 'agent_failed',
  'feedback_new', 'pr_opened', 'pr_review_requested', 'pr_approved',
  'pr_changes_requested', 'pr_merged', 'pr_checks_failed',
  'page_mention', 'page_comment',
  'instance_config_changed', 'numo_message', 'smart_assign_batch',
  'invitation_accepted', 'invitation_declined',
  'instance_alert', 'instance_alert_resolved'
]::text[]));
