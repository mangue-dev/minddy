-- Let an account be deleted again when it owns a project with issues.
--
-- Deleting an auth user is one DELETE run by GoTrue as `supabase_auth_admin`.
-- The foreign keys cascade it to the owned projects and, from them, to their
-- issues, objectives and feedback posts. Postgres runs those cascades as the
-- tables' owner, but it queues the AFTER triggers they fire and runs them at
-- the end of GoTrue's statement, as `supabase_auth_admin`, which holds no
-- privilege on the public tables.
--
-- `purge_issue_relations()` (AFTER DELETE on issues and objectives) deletes
-- from `issue_relations`, so every such deletion failed with
-- `permission denied for table issue_relations` and GoTrue answered
-- "Database error deleting user". `sync_feedback_descendant_objectives()`
-- (AFTER UPDATE OF objective_id on feedback posts) fails the same way when an
-- objective's deletion clears `objective_id` on its feedback.
--
-- Both now run as their owner, like the other triggers that write to another
-- table. They only follow a change the database already accepted: the rows
-- they touch belong to the same issue, objective or merged request.

BEGIN;

CREATE OR REPLACE FUNCTION public.purge_issue_relations()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  DELETE FROM public.issue_relations r
  WHERE r.source_id = OLD.id OR r.target_id = OLD.id;
  RETURN OLD;
END;
$$;
REVOKE ALL ON FUNCTION public.purge_issue_relations() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.sync_feedback_descendant_objectives()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.feedback_posts SET objective_id = NEW.objective_id
    WHERE merged_into_id = NEW.id
      AND objective_id IS DISTINCT FROM NEW.objective_id;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.sync_feedback_descendant_objectives() FROM PUBLIC, anon, authenticated;

COMMIT;
