-- MIN-1080 / MIN-1085: restore the retry column in the history guard.
--
-- 20270108160000 taught every encryption guard to ignore
-- `encryption_attempted_at`, the column the backfill stamps to move a row
-- behind its queue without touching its content. 20270109200170 rewrote
-- `guard_history_encryption` from its original body to exempt `guest_id`, and
-- dropped that exemption. Every attempt on `issue_events` and `page_versions`
-- then raised `history_revision_must_advance`: the RPC
-- `record_encryption_backfill_progress` answered 400 and the maintenance cron
-- reported the `activity` and `page_versions` domains as failed.
--
-- The body below is 20270109200170's with `encryption_attempted_at` exempted
-- again on both sides of the comparison.

CREATE OR REPLACE FUNCTION public.guard_history_encryption()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $function$
DECLARE owner_project uuid;
BEGIN
  IF TG_TABLE_NAME = 'issue_events' AND TG_OP = 'INSERT' THEN
    SELECT COALESCE(
      (SELECT project_id FROM public.issues WHERE id = NEW.issue_id),
      (SELECT project_id FROM public.objectives WHERE id = NEW.objective_id),
      (SELECT project_id FROM public.feedback_posts WHERE id = NEW.feedback_post_id),
      (SELECT project_id FROM public.pages WHERE id = NEW.page_id)) INTO owner_project;
    IF NEW.project_id IS NULL THEN NEW.project_id := owner_project; END IF;
    IF NEW.encryption_version = 0 THEN
      NEW.starts_work := COALESCE(NEW.field = 'status' AND NEW.to_value = 'in_progress', false);
    END IF;
  END IF;
  IF TG_OP = 'INSERT' AND NEW.encryption_version = 0 AND EXISTS (
    SELECT 1 FROM public.envelope_data_keys WHERE scope_kind = 'project'
      AND scope_id = NEW.project_id AND purpose = 'content'
  ) THEN
    RAISE EXCEPTION 'history_requires_encryption' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'UPDATE' THEN
    IF NEW.id IS DISTINCT FROM OLD.id OR NEW.project_id IS DISTINCT FROM OLD.project_id
      OR NEW.page_id IS DISTINCT FROM OLD.page_id THEN
      RAISE EXCEPTION 'history_identity_is_immutable' USING ERRCODE = '23514';
    END IF;
    IF TG_TABLE_NAME = 'issue_events' THEN
      IF NEW.issue_id IS DISTINCT FROM OLD.issue_id OR NEW.objective_id IS DISTINCT FROM OLD.objective_id
        OR NEW.feedback_post_id IS DISTINCT FROM OLD.feedback_post_id
        OR NEW.starts_work IS DISTINCT FROM OLD.starts_work THEN
        RAISE EXCEPTION 'activity_identity_is_immutable' USING ERRCODE = '23514';
      END IF;
    END IF;
    IF NEW.encryption_version < OLD.encryption_version OR NEW.encryption_revision < OLD.encryption_revision THEN
      RAISE EXCEPTION 'history_encryption_downgrade' USING ERRCODE = '23514';
    END IF;
    -- FK deletion may clear attribution; queue attempts do not change content.
    IF ((to_jsonb(NEW) - ARRAY['encryption_checked_at','encryption_attempted_at','encryption_revision','actor_id','author_id','guest_id','api_key_id','author_api_key_id','integration_id'])
        IS DISTINCT FROM (to_jsonb(OLD) - ARRAY['encryption_checked_at','encryption_attempted_at','encryption_revision','actor_id','author_id','guest_id','api_key_id','author_api_key_id','integration_id']))
      AND NEW.encryption_revision <= OLD.encryption_revision THEN
      RAISE EXCEPTION 'history_revision_must_advance' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.guard_history_encryption() FROM PUBLIC, anon, authenticated;
