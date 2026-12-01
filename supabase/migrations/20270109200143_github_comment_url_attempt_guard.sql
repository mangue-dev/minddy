-- Let the comment URL backfill record its attempts on plaintext rows (MIN-1043).
--
-- `guard_github_comment_url()` refuses any write to a plaintext forge comment
-- URL once its project holds an encryption marker, ignoring only
-- `html_url_encryption_checked_at`. Migration 20270108160000 added
-- `html_url_encryption_attempted_at`, and the backfill now stamps that column
-- through `record_encryption_backfill_progress` before it encrypts the row.
-- On a legacy plaintext row of a sealed project the guard took that stamp for
-- a plaintext edit and raised `github_comment_url_requires_encryption`. The
-- row's attempt cursor never moved, so it stayed first in the queue and the
-- domain failed on every maintenance run.
--
-- The guard now ignores both progress columns. Every other rule is unchanged:
-- identity stays immutable, encryption cannot be downgraded, and any other
-- plaintext write in a sealed project is still refused.

BEGIN;

CREATE OR REPLACE FUNCTION public.guard_github_comment_url()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE project uuid;
BEGIN
  SELECT i.project_id INTO project FROM public.issues i
    WHERE i.id = NEW.issue_id FOR SHARE;
  IF project IS NULL THEN
    RAISE EXCEPTION 'github_comment_url_parent_missing' USING ERRCODE = '23503';
  END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(project::text, 59125));
  IF TG_OP = 'UPDATE' AND
      (NEW.issue_id, NEW.remote_comment_id, NEW.comment_id) IS DISTINCT FROM
      (OLD.issue_id, OLD.remote_comment_id, OLD.comment_id) THEN
    RAISE EXCEPTION 'github_comment_url_identity_is_immutable' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.html_url_encryption_version > 0 AND
      NEW.html_url_encryption_version = 0 THEN
    RAISE EXCEPTION 'github_comment_url_encryption_downgrade' USING ERRCODE = '23514';
  END IF;
  IF NEW.html_url_encryption_version > 0 THEN
    INSERT INTO public.github_issue_comment_url_encryption_scopes(project_id)
      VALUES(project) ON CONFLICT DO NOTHING;
  ELSIF EXISTS (SELECT 1 FROM public.github_issue_comment_url_encryption_scopes
      WHERE project_id = project) AND
      (TG_OP = 'INSERT' OR
       pg_catalog.to_jsonb(NEW) - 'html_url_encryption_checked_at'
         - 'html_url_encryption_attempted_at' IS DISTINCT FROM
       pg_catalog.to_jsonb(OLD) - 'html_url_encryption_checked_at'
         - 'html_url_encryption_attempted_at') THEN
    RAISE EXCEPTION 'github_comment_url_requires_encryption' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guard_github_comment_url() FROM PUBLIC, anon, authenticated;

COMMIT;
