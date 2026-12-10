-- MIN-1106: inserts that skipped the server's checks.
--
-- 1. Projects. Creation inserted with the session client after the plan
--    check, so a direct REST insert ignored the project limit, and two
--    concurrent creations could both pass it. `create_project_guarded` locks
--    the owner, counts the projects they can access (owned, or joined and
--    not owned, trash excluded, as `countAccessibleProjects` does) and
--    inserts in one transaction. Clients lose INSERT on projects.
-- 2. Memberships. The owner could insert any `project_members` row directly,
--    skipping consent, the guest limit and the audit. Memberships are created
--    only by the guarded definers (acceptance, invite link, transfer).
-- 3. Comments. A client insert may no longer claim an end user's voice
--    (`feedback_user_id`) or an API key; the server writes those.
-- 4. Issue categories. A category must belong to its issue's project.

CREATE OR REPLACE FUNCTION public.create_project_guarded(
  p_owner_id uuid,
  p_project_limit integer,
  p_project jsonb
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_allowed constant text[] := ARRAY[
    'id', 'orb_seed', 'name', 'automations', 'smart_assign_rules',
    'encrypted_content', 'encryption_version', 'key', 'color',
    'smart_assign_enabled', 'smart_assign_enabled_at', 'feedback_team_language'
  ];
  v_columns text;
  v_count integer;
  v_row jsonb;
BEGIN
  IF p_owner_id IS NULL OR p_project IS NULL
     OR pg_catalog.jsonb_typeof(p_project) <> 'object' THEN
    RAISE EXCEPTION 'invalid_project' USING ERRCODE = '22023';
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_catalog.jsonb_object_keys(p_project) AS k(name)
    WHERE k.name <> ALL (v_allowed)
  ) THEN
    RAISE EXCEPTION 'invalid_project_column' USING ERRCODE = '22023';
  END IF;

  -- One creation at a time per owner, so the count below cannot go stale.
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('project-create:' || p_owner_id::text, 0));

  IF p_project_limit IS NOT NULL THEN
    SELECT
      (SELECT pg_catalog.count(*) FROM public.projects AS p
        WHERE p.owner_id = p_owner_id AND p.deleted_at IS NULL)
      + (SELECT pg_catalog.count(*) FROM public.project_members AS m
          JOIN public.projects AS p ON p.id = m.project_id
          WHERE m.user_id = p_owner_id AND p.deleted_at IS NULL
            AND p.owner_id <> p_owner_id)
    INTO v_count;
    IF v_count + 1 > p_project_limit THEN
      RAISE EXCEPTION 'project_limit_reached' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  -- Only the columns given, so the others keep their defaults.
  SELECT pg_catalog.string_agg(pg_catalog.quote_ident(k.name), ', ')
  INTO v_columns
  FROM pg_catalog.jsonb_object_keys(p_project) AS k(name);

  EXECUTE pg_catalog.format(
    'INSERT INTO public.projects (owner_id%1$s) '
    'SELECT $2%1$s FROM pg_catalog.jsonb_populate_record(NULL::public.projects, $1) '
    'RETURNING pg_catalog.to_jsonb(projects.*)',
    CASE WHEN v_columns IS NULL THEN '' ELSE ', ' || v_columns END
  ) INTO v_row USING p_project, p_owner_id;

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.create_project_guarded(uuid, integer, jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_project_guarded(uuid, integer, jsonb)
  TO service_role;

DROP POLICY IF EXISTS "projects_insert" ON public.projects;
REVOKE INSERT ON public.projects FROM anon, authenticated;

DROP POLICY IF EXISTS "project_members_insert" ON public.project_members;
REVOKE INSERT, UPDATE, TRUNCATE, TRIGGER, REFERENCES ON public.project_members
  FROM anon, authenticated;

DROP POLICY IF EXISTS "comments_insert" ON public.comments;
CREATE POLICY "comments_insert" ON public.comments FOR INSERT TO authenticated
  WITH CHECK (author_id = (SELECT auth.uid()) AND via_assistant = false AND via_mcp = false
    AND feedback_user_id IS NULL AND api_key_id IS NULL
    AND public.can_comment_on_parent(issue_id, objective_id, feedback_post_id,
      visibility = 'public'));

CREATE OR REPLACE FUNCTION public.guard_issue_category_project()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.issues AS i
    JOIN public.categories AS c ON c.project_id = i.project_id
    WHERE i.id = NEW.issue_id AND c.id = NEW.category_id
  ) THEN
    RAISE EXCEPTION 'category_not_in_project' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guard_issue_category_project() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS issue_categories_same_project ON public.issue_categories;
CREATE TRIGGER issue_categories_same_project
  BEFORE INSERT OR UPDATE ON public.issue_categories
  FOR EACH ROW EXECUTE FUNCTION public.guard_issue_category_project();
