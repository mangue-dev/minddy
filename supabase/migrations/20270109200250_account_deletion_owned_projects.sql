-- Let an account be deleted when it is linked twice to a row it owns (MIN-1239).
--
-- Deleting an auth user is one DELETE run by GoTrue. Its foreign keys clear
-- the author columns (ON DELETE SET NULL) and cascade to the owned projects
-- and to the account's API keys. Postgres queues all of it as AFTER triggers of
-- the same statement. A row linked twice to the account (an issue created by
-- and assigned to the same person, a comment with an author and an API key) is
-- therefore updated twice in one transaction, and the second update makes
-- Postgres check every foreign key of the row again. By then the project, or
-- the issue, is already gone while the row still waits for its own cascade:
-- `violates foreign key constraint "issues_project_id_fkey"`, and GoTrue
-- answers "Database error deleting user".
--
-- The owned projects now leave first, in their own statement and in the same
-- transaction: their rows are gone before any author column is cleared, and a
-- failure still leaves the whole account. Rows in other people's projects keep
-- their parents, so checking them again succeeds.
--
-- It runs as its owner: GoTrue's role holds no privilege on public tables.

BEGIN;

CREATE OR REPLACE FUNCTION public.delete_account_owned_projects()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  DELETE FROM public.projects WHERE owner_id = OLD.id;
  RETURN OLD;
END;
$$;
REVOKE ALL ON FUNCTION public.delete_account_owned_projects() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS users_delete_owned_projects ON auth.users;
CREATE TRIGGER users_delete_owned_projects
BEFORE DELETE ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.delete_account_owned_projects();

COMMIT;
