-- Storage usage by category (MIN-1045). The Usage & billing page shows how
-- much of the storage included in a plan an account uses, and what uses it.
--
-- Two things were outside the quota of MIN-348 and join it here:
--   * pull request attachments, in the `forge-attachments` bucket;
--   * the rows themselves: tickets, pages, comments, history, conversations.
--
-- Measuring rows reads every table once per account, which is too heavy for
-- the quota check that runs on every upload. The measure is therefore kept in
-- `account_data_usage` and refreshed by the server: when the billing page is
-- read, and at most once a day after an upload check.

BEGIN;

CREATE TABLE public.account_data_usage (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  data_bytes bigint NOT NULL CHECK (data_bytes >= 0),
  measured_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.account_data_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.account_data_usage FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.account_data_usage TO service_role;
COMMENT ON TABLE public.account_data_usage IS
  'Last measured weight of the rows charged to an account (MIN-1045). Service role only.';

-- The SQL expression giving the stored size of one row of a table: a tuple
-- header plus each column as it sits on disk. `pg_column_size` of a single
-- column reads the size of a compressed or out-of-line value from its pointer;
-- the whole-row form would fetch and decompress every large text first.
CREATE FUNCTION public.storage_row_width_sql(p_table regclass, p_alias text)
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT '24 + ' || pg_catalog.string_agg(
    pg_catalog.format(
      'COALESCE(pg_catalog.pg_column_size(%I.%I), 0)', p_alias, a.attname),
    ' + ' ORDER BY a.attnum)
  FROM pg_catalog.pg_attribute AS a
  WHERE a.attrelid = p_table AND a.attnum > 0 AND NOT a.attisdropped
$$;
REVOKE ALL ON FUNCTION public.storage_row_width_sql(regclass, text)
  FROM PUBLIC, anon, authenticated, service_role;

-- Every row stored for the projects an account owns and for the account
-- itself. The rule follows the schema instead of a list that a new table
-- would silently escape: a table with a `project_id` is charged to the owner
-- of that project, a table with a `user_id` (and no project on the row) to
-- that account. Three tables hang from a parent without naming the project or
-- the account and are followed through it.
CREATE FUNCTION public.account_data_bytes_measure(p_user uuid)
RETURNS bigint
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  owned uuid[];
  target record;
  scope_filter text;
  part bigint;
  total bigint := 0;
BEGIN
  IF p_user IS NULL THEN
    RETURN 0;
  END IF;
  SELECT COALESCE(pg_catalog.array_agg(project.id), '{}'::uuid[])
  INTO owned
  FROM public.projects AS project
  WHERE project.owner_id = p_user;

  FOR target IN
    SELECT c.oid::regclass AS relation, scoped.has_project, scoped.has_user,
           scoped.has_owner
    FROM pg_catalog.pg_class AS c
    JOIN pg_catalog.pg_namespace AS n ON n.oid = c.relnamespace
    CROSS JOIN LATERAL (
      SELECT
        COALESCE(pg_catalog.bool_or(a.attname = 'project_id'), false) AS has_project,
        COALESCE(pg_catalog.bool_or(a.attname = 'user_id'), false) AS has_user,
        COALESCE(pg_catalog.bool_or(a.attname = 'owner_id'), false) AS has_owner
      FROM pg_catalog.pg_attribute AS a
      WHERE a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
        AND a.atttypid = 'pg_catalog.uuid'::pg_catalog.regtype
        AND a.attname IN ('project_id', 'user_id', 'owner_id')
    ) AS scoped
    WHERE n.nspname = 'public' AND c.relkind = 'r'
      AND (scoped.has_project OR scoped.has_user OR scoped.has_owner)
    ORDER BY c.relname
  LOOP
    scope_filter := CASE
      WHEN target.has_project AND target.has_user THEN
        't.project_id = ANY($1) OR (t.project_id IS NULL AND t.user_id = $2)'
      WHEN target.has_project THEN 't.project_id = ANY($1)'
      WHEN target.has_user THEN 't.user_id = $2'
      ELSE 't.owner_id = $2'
    END;
    EXECUTE pg_catalog.format(
      'SELECT COALESCE(SUM(%s), 0)::bigint FROM %s AS t WHERE ($1 IS NOT NULL AND $2 IS NOT NULL) AND (%s)',
      public.storage_row_width_sql(target.relation, 't'),
      target.relation,
      scope_filter
    ) INTO part USING owned, p_user;
    total := total + part;
  END LOOP;

  EXECUTE pg_catalog.format(
    'SELECT COALESCE(SUM(%s), 0)::bigint
       FROM public.assistant_messages AS t
       JOIN public.conversations AS parent ON parent.id = t.conversation_id
      WHERE parent.project_id = ANY($1)
         OR (parent.project_id IS NULL AND parent.user_id = $2)',
    public.storage_row_width_sql('public.assistant_messages'::regclass, 't')
  ) INTO part USING owned, p_user;
  total := total + part;

  EXECUTE pg_catalog.format(
    'SELECT COALESCE(SUM(%s), 0)::bigint
       FROM public.numo_turn_events AS t
       JOIN public.numo_assistant_turns AS parent ON parent.id = t.turn_id
      WHERE parent.user_id = $2 AND $1 IS NOT NULL',
    public.storage_row_width_sql('public.numo_turn_events'::regclass, 't')
  ) INTO part USING owned, p_user;
  total := total + part;

  EXECUTE pg_catalog.format(
    'SELECT COALESCE(SUM(%s), 0)::bigint
       FROM public.pull_requests AS t
       JOIN public.issues AS parent ON parent.id = t.issue_id
      WHERE parent.project_id = ANY($1) AND $2 IS NOT NULL',
    public.storage_row_width_sql('public.pull_requests'::regclass, 't')
  ) INTO part USING owned, p_user;
  total := total + part;

  RETURN total;
END;
$$;
REVOKE ALL ON FUNCTION public.account_data_bytes_measure(uuid)
  FROM PUBLIC, anon, authenticated, service_role;

-- Returns the measure, taking a new one when the last is older than the
-- caller accepts.
CREATE FUNCTION public.refresh_account_data_bytes(
  p_user uuid, p_max_age_seconds integer DEFAULT 600
) RETURNS bigint
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  cached bigint;
  measured bigint;
BEGIN
  IF p_user IS NULL OR NOT EXISTS (
    SELECT 1 FROM auth.users AS account WHERE account.id = p_user
  ) THEN
    RETURN 0;
  END IF;
  SELECT usage.data_bytes INTO cached
  FROM public.account_data_usage AS usage
  WHERE usage.user_id = p_user
    AND usage.measured_at > pg_catalog.now() - pg_catalog.make_interval(
      secs => GREATEST(COALESCE(p_max_age_seconds, 0), 0));
  IF FOUND THEN
    RETURN cached;
  END IF;
  measured := public.account_data_bytes_measure(p_user);
  INSERT INTO public.account_data_usage AS usage (user_id, data_bytes, measured_at)
  VALUES (p_user, measured, pg_catalog.now())
  ON CONFLICT (user_id) DO UPDATE
    SET data_bytes = EXCLUDED.data_bytes, measured_at = EXCLUDED.measured_at;
  RETURN measured;
END;
$$;
REVOKE ALL ON FUNCTION public.refresh_account_data_bytes(uuid, integer)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.refresh_account_data_bytes(uuid, integer)
  TO service_role;

-- The same refresh for the account that pays for a project.
CREATE FUNCTION public.refresh_project_storage_data(
  p_project uuid, p_max_age_seconds integer DEFAULT 86400
) RETURNS bigint
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = '' AS $$
  SELECT public.refresh_account_data_bytes(project.owner_id, p_max_age_seconds)
  FROM public.projects AS project
  WHERE project.id = p_project
$$;
REVOKE ALL ON FUNCTION public.refresh_project_storage_data(uuid, integer)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.refresh_project_storage_data(uuid, integer)
  TO service_role;

-- What an account stores, by category. File sizes are the stored ones, the
-- sizes the quota counts: an encrypted object weighs its ciphertext.
CREATE FUNCTION public.account_storage_usage(p_user uuid)
RETURNS TABLE(category text, bytes bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  WITH charged AS (
    SELECT object.name, object.bucket_id,
      split_part(object.name, '/', 1) AS root,
      COALESCE(public.storage_object_size_bytes(object.metadata), 0) AS bytes
    FROM storage.objects AS object
    LEFT JOIN public.project_storage_owners AS attribution
      ON split_part(object.name, '/', 1) = 'projects'
     AND attribution.project_id = CASE
       WHEN split_part(object.name, '/', 2) ~*
            '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       THEN split_part(object.name, '/', 2)::uuid
     END
    WHERE object.bucket_id IN ('attachments', 'forge-attachments')
      AND (
        attribution.owner_id = p_user
        OR (
          object.bucket_id = 'attachments'
          AND split_part(object.name, '/', 1) = 'chat'
          AND split_part(object.name, '/', 2) = p_user::text
        )
      )
  ), labelled AS (
    SELECT CASE
        WHEN charged.bucket_id = 'forge-attachments' THEN 'pull_requests'
        WHEN charged.root = 'chat' THEN 'numo'
        WHEN EXISTS (
          SELECT 1 FROM public.attachments AS resource
          WHERE resource.storage_path = charged.name
        ) THEN 'attachments'
        WHEN EXISTS (
          SELECT 1 FROM public.page_files AS file
          WHERE file.storage_path = charged.name
        ) THEN 'pages'
        ELSE 'inline'
      END AS category,
      charged.bytes
    FROM charged
  )
  SELECT labelled.category, COALESCE(SUM(labelled.bytes), 0)::bigint
  FROM labelled
  GROUP BY labelled.category
  UNION ALL
  SELECT 'data', COALESCE((
    SELECT usage.data_bytes
    FROM public.account_data_usage AS usage
    WHERE usage.user_id = p_user
  ), 0)::bigint
$$;
REVOKE ALL ON FUNCTION public.account_storage_usage(uuid)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.account_storage_usage(uuid)
  TO service_role;

-- The figure the quota compares with the plan: files of both buckets plus the
-- last measured rows. Kept as one direct sum, without the per-category
-- lookups, because it runs under the quota lock on every upload.
CREATE OR REPLACE FUNCTION public.account_storage_bytes(p_user uuid)
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT (
    COALESCE((
      SELECT SUM(COALESCE(public.storage_object_size_bytes(object.metadata), 0))
      FROM storage.objects AS object
      LEFT JOIN public.project_storage_owners AS attribution
        ON split_part(object.name, '/', 1) = 'projects'
       AND attribution.project_id = CASE
         WHEN split_part(object.name, '/', 2) ~*
              '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
         THEN split_part(object.name, '/', 2)::uuid
       END
      WHERE object.bucket_id IN ('attachments', 'forge-attachments')
        AND (
          attribution.owner_id = p_user
          OR (
            object.bucket_id = 'attachments'
            AND split_part(object.name, '/', 1) = 'chat'
            AND split_part(object.name, '/', 2) = p_user::text
          )
        )
    ), 0)
    + COALESCE((
      SELECT usage.data_bytes
      FROM public.account_data_usage AS usage
      WHERE usage.user_id = p_user
    ), 0)
  )::bigint
$$;

REVOKE ALL ON FUNCTION public.account_storage_bytes(uuid)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.account_storage_bytes(uuid)
  TO service_role;

COMMIT;
