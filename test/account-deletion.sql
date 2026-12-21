-- An account that owns a project, and is linked several times to the same rows,
-- can be deleted (MIN-1239). Needs every migration and a superuser connection
-- (`supabase_admin`); leaves nothing behind. Run by
-- scripts/self-hosting-migrate.integration.test.mjs.
\set ON_ERROR_STOP 1
BEGIN;

INSERT INTO auth.users (id, email) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'leaving@example.com'),
  ('a0000000-0000-4000-8000-000000000002', 'staying@example.com');
INSERT INTO public.projects (id, owner_id, key) VALUES
  ('c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'OWN'),
  ('c0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', 'OTHER');

-- The content is written without triggers: its guards are tested elsewhere.
SET LOCAL session_replication_role = replica;
INSERT INTO public.api_keys (id, user_id, name, key_hash, key_prefix) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001',
   'Test', 'account-deletion-test', 'test');
-- In each project: an issue created by and assigned to the leaving account, and
-- its comment, written through MCP, with an author and an API key.
INSERT INTO public.issues (id, project_id, number, title, created_by, assignee_id) VALUES
  ('d0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 1, 'Test',
   'a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001'),
  ('d0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000002', 1, 'Test',
   'a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001');
INSERT INTO public.comments (id, project_id, issue_id, body, author_id, api_key_id) VALUES
  ('e0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001',
   'd0000000-0000-4000-8000-000000000001', 'Test', 'a0000000-0000-4000-8000-000000000001',
   'b0000000-0000-4000-8000-000000000001'),
  ('e0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000002',
   'd0000000-0000-4000-8000-000000000002', 'Test', 'a0000000-0000-4000-8000-000000000001',
   'b0000000-0000-4000-8000-000000000001');
SET LOCAL session_replication_role = origin;

-- The statement and the role GoTrue uses.
SET LOCAL ROLE supabase_auth_admin;
DELETE FROM auth.users WHERE id = 'a0000000-0000-4000-8000-000000000001';
RESET ROLE;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM auth.users WHERE id = 'a0000000-0000-4000-8000-000000000001')
    OR EXISTS (SELECT 1 FROM public.projects WHERE id = 'c0000000-0000-4000-8000-000000000001')
    OR EXISTS (SELECT 1 FROM public.issues WHERE id = 'd0000000-0000-4000-8000-000000000001')
    OR EXISTS (SELECT 1 FROM public.comments WHERE id = 'e0000000-0000-4000-8000-000000000001')
  THEN RAISE EXCEPTION 'the account, its project or its content is still there'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.issues WHERE id = 'd0000000-0000-4000-8000-000000000002'
      AND created_by IS NULL AND assignee_id IS NULL)
    OR NOT EXISTS (SELECT 1 FROM public.comments WHERE id = 'e0000000-0000-4000-8000-000000000002'
      AND author_id IS NULL AND api_key_id IS NULL)
  THEN RAISE EXCEPTION 'content in another account''s project must stay, without its author'; END IF;
END;
$$;

ROLLBACK;
\echo account deletion: ok
