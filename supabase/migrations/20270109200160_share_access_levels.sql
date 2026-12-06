-- Granular sharing of pages and databases (MIN-1065).
--
-- A share link gains an access level (read, comment, edit), a generation that
-- invalidates everything issued under its previous settings, and a disabled
-- state that keeps its statistics. A visitor who comments or edits has no
-- minddy account: `share_guests` holds their name and their session, and the
-- tables that record the author of a page gesture gain a `guest_id`.
--
-- Compatible with the previous release: every new column is nullable or has a
-- default, existing shares stay `read`, and code that never writes the new
-- columns keeps working.

BEGIN;

-- 1. Access level, generation and disabled state of a share.
ALTER TABLE public.view_shares
  ADD COLUMN access text NOT NULL DEFAULT 'read'
    CONSTRAINT view_shares_access_check CHECK (access IN ('read', 'comment', 'edit')),
  ADD COLUMN generation bigint NOT NULL DEFAULT 1,
  ADD COLUMN disabled_at timestamp with time zone,
  ADD CONSTRAINT view_shares_public_is_read_only
    CHECK (level = 'password' OR access = 'read');

COMMENT ON COLUMN public.view_shares.access IS
  'What the link grants (MIN-1065): read, comment or edit. A public link is always read.';
COMMENT ON COLUMN public.view_shares.generation IS
  'Rotates when the password, level, access or disabled state changes (MIN-1065): unlock cookies, guest sessions and the live topic issued before it stop working.';
COMMENT ON COLUMN public.view_shares.disabled_at IS
  'A disabled link answers 404 but keeps its row and statistics (MIN-1065).';

-- A public link cannot carry comment or edit access: a writer that only knows
-- `level` (the previous release) makes a link public without touching
-- `access`, so the row is brought back to `read` here rather than refused.
CREATE FUNCTION public.rotate_view_share_generation()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
BEGIN
  IF NEW.level = 'public' THEN
    NEW.access := 'read';
  END IF;
  IF NEW.level IS DISTINCT FROM OLD.level
     OR NEW.access IS DISTINCT FROM OLD.access
     OR NEW.password_hash IS DISTINCT FROM OLD.password_hash
     OR NEW.disabled_at IS DISTINCT FROM OLD.disabled_at THEN
    NEW.generation := OLD.generation + 1;
  ELSE
    NEW.generation := OLD.generation;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER view_shares_rotate_generation
  BEFORE UPDATE ON public.view_shares
  FOR EACH ROW EXECUTE FUNCTION public.rotate_view_share_generation();

-- 2. Guests of a share: a name and a session, no account.
CREATE TABLE public.share_guests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  share_id uuid NOT NULL REFERENCES public.view_shares(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  -- Encrypted in the project scope when content encryption is on.
  display_name text NOT NULL,
  session_token_hash text NOT NULL UNIQUE
    CONSTRAINT share_guests_session_hash_check CHECK (session_token_hash ~ '^[a-f0-9]{64}$'),
  -- The share generation the session was opened at.
  generation bigint NOT NULL,
  -- The minddy account of a visitor who happens to be signed in, if any.
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  -- How the identity was established. MIN-1065 only writes `name`; the other
  -- values and `external_id` are reserved for verified identities (MIN-1060).
  verified_via text NOT NULL DEFAULT 'name'
    CONSTRAINT share_guests_verified_via_check
      CHECK (verified_via IN ('name', 'email', 'github', 'gitlab')),
  external_id text,
  external_id_lookup text
    CONSTRAINT share_guests_external_lookup_check
      CHECK (external_id_lookup IS NULL OR external_id_lookup ~ '^[a-f0-9]{64}$'),
  revoked_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  last_seen_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX share_guests_share_idx ON public.share_guests (share_id, created_at DESC);
CREATE INDEX share_guests_project_idx ON public.share_guests (project_id);
CREATE INDEX share_guests_user_idx ON public.share_guests (user_id) WHERE user_id IS NOT NULL;
CREATE UNIQUE INDEX share_guests_external_unique
  ON public.share_guests (share_id, verified_via, external_id_lookup)
  WHERE external_id_lookup IS NOT NULL;

ALTER TABLE public.share_guests ENABLE ROW LEVEL SECURITY;
-- No policy: guests are read and written by the server only.
REVOKE ALL ON TABLE public.share_guests FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.share_guests TO service_role;

COMMENT ON TABLE public.share_guests IS
  'Visitors who comment or edit through a share link without a minddy account (MIN-1065). Service role only.';

-- 3. The author of a page gesture may be a guest. At most one of the account
--    and the guest is set; both are null once the author was deleted.
ALTER TABLE public.page_comments
  ADD COLUMN guest_id uuid REFERENCES public.share_guests(id) ON DELETE SET NULL;
ALTER TABLE public.page_comments
  ADD CONSTRAINT page_comments_single_author CHECK (author_id IS NULL OR guest_id IS NULL) NOT VALID;
ALTER TABLE public.page_comments VALIDATE CONSTRAINT page_comments_single_author;

ALTER TABLE public.page_versions
  ADD COLUMN guest_id uuid REFERENCES public.share_guests(id) ON DELETE SET NULL;
ALTER TABLE public.page_versions
  ADD CONSTRAINT page_versions_single_author CHECK (author_id IS NULL OR guest_id IS NULL) NOT VALID;
ALTER TABLE public.page_versions VALIDATE CONSTRAINT page_versions_single_author;

ALTER TABLE public.page_collaboration_batches
  ADD COLUMN guest_id uuid REFERENCES public.share_guests(id) ON DELETE SET NULL;
ALTER TABLE public.page_collaboration_batches
  ADD CONSTRAINT page_collaboration_batches_single_author
    CHECK (author_id IS NULL OR guest_id IS NULL) NOT VALID;
ALTER TABLE public.page_collaboration_batches
  VALIDATE CONSTRAINT page_collaboration_batches_single_author;

ALTER TABLE public.page_files
  ADD COLUMN guest_id uuid REFERENCES public.share_guests(id) ON DELETE SET NULL;
ALTER TABLE public.page_files
  ADD CONSTRAINT page_files_single_author CHECK (created_by IS NULL OR guest_id IS NULL) NOT VALID;
ALTER TABLE public.page_files VALIDATE CONSTRAINT page_files_single_author;

ALTER TABLE public.issue_events
  ADD COLUMN guest_id uuid REFERENCES public.share_guests(id) ON DELETE SET NULL;
ALTER TABLE public.issue_events
  ADD CONSTRAINT issue_events_single_actor CHECK (actor_id IS NULL OR guest_id IS NULL) NOT VALID;
ALTER TABLE public.issue_events VALIDATE CONSTRAINT issue_events_single_actor;

ALTER TABLE public.pages
  ADD COLUMN created_guest_id uuid REFERENCES public.share_guests(id) ON DELETE SET NULL,
  ADD COLUMN updated_guest_id uuid REFERENCES public.share_guests(id) ON DELETE SET NULL;
ALTER TABLE public.pages
  ADD CONSTRAINT pages_single_creator CHECK (created_by IS NULL OR created_guest_id IS NULL) NOT VALID,
  ADD CONSTRAINT pages_single_writer CHECK (updated_by IS NULL OR updated_guest_id IS NULL) NOT VALID;
ALTER TABLE public.pages VALIDATE CONSTRAINT pages_single_creator;
ALTER TABLE public.pages VALIDATE CONSTRAINT pages_single_writer;

CREATE INDEX page_comments_guest_idx ON public.page_comments (guest_id) WHERE guest_id IS NOT NULL;

-- A page written by an account stops naming the guest who wrote it before,
-- and the reverse: every writer sets one of the two columns, and this keeps
-- the other from going stale whichever path wrote the row.
CREATE FUNCTION public.clear_stale_page_writer()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
BEGIN
  IF NEW.updated_by IS NOT NULL AND NEW.updated_by IS DISTINCT FROM OLD.updated_by
     AND NEW.updated_guest_id IS NOT DISTINCT FROM OLD.updated_guest_id THEN
    NEW.updated_guest_id := NULL;
  ELSIF NEW.updated_guest_id IS NOT NULL
     AND NEW.updated_guest_id IS DISTINCT FROM OLD.updated_guest_id
     AND NEW.updated_by IS NOT DISTINCT FROM OLD.updated_by THEN
    NEW.updated_by := NULL;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER pages_clear_stale_writer
  BEFORE UPDATE OF updated_by, updated_guest_id ON public.pages
  FOR EACH ROW EXECUTE FUNCTION public.clear_stale_page_writer();

-- 4. The journal reader returns the guest author too.
DROP FUNCTION public.read_page_collaboration_journal(uuid, uuid, text, bigint, integer, bigint);
CREATE FUNCTION public.read_page_collaboration_journal(
  p_page_id uuid,
  p_project_id uuid,
  p_field text,
  p_since bigint,
  p_max_rows integer,
  p_max_bytes bigint
)
 RETURNS TABLE (
  page_id uuid, project_id uuid, field text, base_revision bigint, step_count integer,
  client_id text, author_id uuid, author_kind text, author_api_key_id uuid,
  authored boolean, created_at timestamp with time zone, steps jsonb,
  encrypted_content text, encryption_version integer, guest_id uuid
 )
 LANGUAGE sql
 STABLE
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT r.page_id, r.project_id, r.field, r.base_revision, r.step_count, r.client_id,
    r.author_id, r.author_kind, r.author_api_key_id, r.authored, r.created_at, r.steps,
    r.encrypted_content, r.encryption_version, r.guest_id
  FROM (
    SELECT b.*, COALESCE(sum(b.size_bytes) OVER (ORDER BY b.base_revision
      ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING), 0) AS bytes_before
    FROM public.page_collaboration_batches AS b
    WHERE b.page_id = p_page_id
      AND b.project_id = p_project_id
      AND b.field = p_field
      AND b.base_revision >= p_since
    ORDER BY b.base_revision
    LIMIT GREATEST(1, LEAST(p_max_rows, 500))
  ) AS r
  WHERE r.bytes_before < GREATEST(p_max_bytes, 1)
  ORDER BY r.base_revision;
$function$;

REVOKE ALL ON FUNCTION public.read_page_collaboration_journal(uuid, uuid, text, bigint, integer, bigint)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.read_page_collaboration_journal(uuid, uuid, text, bigint, integer, bigint)
  TO service_role;

-- The projection writer stores the guest who wrote last. Unchanged otherwise
-- from 20270109200060.
CREATE OR REPLACE FUNCTION public.write_page_collaboration_projection(
  p_page_id uuid,
  p_values jsonb,
  p_body_revision bigint,
  p_title_revision bigint
)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  PERFORM pg_catalog.set_config('minddy.page_collaboration_commit', 'on', true);
  UPDATE public.pages SET
    title = CASE WHEN p_values ? 'title' THEN p_values->>'title' ELSE title END,
    icon = CASE WHEN p_values ? 'icon' THEN p_values->>'icon' ELSE icon END,
    content = CASE WHEN p_values ? 'content'
      THEN NULLIF(p_values->'content', 'null'::jsonb) ELSE content END,
    database_schema = CASE WHEN p_values ? 'database_schema'
      THEN NULLIF(p_values->'database_schema', 'null'::jsonb) ELSE database_schema END,
    database_title_name = CASE WHEN p_values ? 'database_title_name'
      THEN p_values->>'database_title_name' ELSE database_title_name END,
    property_values = CASE WHEN p_values ? 'property_values'
      THEN NULLIF(p_values->'property_values', 'null'::jsonb) ELSE property_values END,
    search_text = CASE WHEN p_values ? 'search_text'
      THEN p_values->>'search_text' ELSE search_text END,
    encrypted_content = CASE WHEN p_values ? 'encrypted_content'
      THEN p_values->>'encrypted_content' ELSE encrypted_content END,
    encryption_version = CASE WHEN p_values ? 'encryption_version'
      THEN (p_values->>'encryption_version')::integer ELSE encryption_version END,
    page_is_blank = CASE WHEN p_values ? 'page_is_blank'
      THEN (p_values->>'page_is_blank')::boolean ELSE page_is_blank END,
    page_is_database = CASE WHEN p_values ? 'page_is_database'
      THEN (p_values->>'page_is_database')::boolean ELSE page_is_database END,
    page_has_values = CASE WHEN p_values ? 'page_has_values'
      THEN (p_values->>'page_has_values')::boolean ELSE page_has_values END,
    version = CASE WHEN p_values ? 'version'
      THEN (p_values->>'version')::integer ELSE version END,
    -- An author whose account (or API key) was deleted since their batch:
    -- the reference becomes NULL, as ON DELETE SET NULL would have made it.
    updated_by = CASE WHEN p_values ? 'updated_by'
      THEN (SELECT account.id FROM auth.users AS account
        WHERE account.id = NULLIF(p_values->>'updated_by', '')::uuid)
      ELSE updated_by END,
    -- A guest author travels beside the account author: one of the two at
    -- most, and both absent once the author was deleted (MIN-1065).
    updated_guest_id = CASE WHEN p_values ? 'updated_by'
      THEN (SELECT guest.id FROM public.share_guests AS guest
        WHERE guest.id = NULLIF(p_values->>'updated_guest_id', '')::uuid)
      ELSE updated_guest_id END,
    updated_kind = CASE WHEN p_values ? 'updated_kind'
      THEN p_values->>'updated_kind' ELSE updated_kind END,
    updated_api_key_id = CASE WHEN p_values ? 'updated_kind'
      THEN (SELECT api_key.id FROM public.api_keys AS api_key
        WHERE api_key.id = NULLIF(p_values->>'updated_api_key_id', '')::uuid)
      ELSE updated_api_key_id END,
    favorite = CASE WHEN p_values ? 'favorite'
      THEN (p_values->>'favorite')::boolean ELSE favorite END,
    parent_id = CASE WHEN p_values ? 'parent_id'
      THEN NULLIF(p_values->>'parent_id', '')::uuid ELSE parent_id END,
    position = CASE WHEN p_values ? 'position'
      THEN p_values->>'position' ELSE position END,
    body_revision = p_body_revision,
    title_revision = p_title_revision
  WHERE id = p_page_id;
  PERFORM pg_catalog.set_config('minddy.page_collaboration_commit', 'off', true);

  -- Pending since the first step the row does not reflect yet, if any.
  UPDATE public.page_collaboration_heads AS h
  SET pending_since = CASE
    WHEN h.revision <= CASE h.field WHEN 'body' THEN p_body_revision ELSE p_title_revision END
      THEN NULL
    ELSE (
      SELECT min(b.created_at) FROM public.page_collaboration_batches AS b
      WHERE b.page_id = p_page_id AND b.field = h.field
        AND b.base_revision >= CASE h.field
          WHEN 'body' THEN p_body_revision ELSE p_title_revision END
    )
  END
  WHERE h.page_id = p_page_id;

  -- Bounded retention, never below the materialized revision: keep the last
  -- 2,000 revisions of each stream for at most seven days. A client older
  -- than the retained suffix receives a reset instead of a rebase.
  DELETE FROM public.page_collaboration_batches AS b
  USING public.page_collaboration_heads AS h
  WHERE b.page_id = p_page_id
    AND h.page_id = b.page_id AND h.field = b.field
    AND b.base_revision + b.step_count <= CASE b.field
      WHEN 'body' THEN p_body_revision ELSE p_title_revision END
    AND (b.base_revision + b.step_count <= h.revision - 2000
      OR b.created_at < pg_catalog.now() - interval '7 days');

  -- And at most 8 MB of materialized steps per stream: a writer alternating
  -- large insertions and deletions cannot make the journal grow without end.
  DELETE FROM public.page_collaboration_batches AS b
  USING (
    SELECT r.field, r.base_revision,
      sum(r.size_bytes) OVER (PARTITION BY r.field ORDER BY r.base_revision DESC) AS newer_bytes
    FROM public.page_collaboration_batches AS r
    WHERE r.page_id = p_page_id
  ) AS ranked
  WHERE b.page_id = p_page_id
    AND b.field = ranked.field AND b.base_revision = ranked.base_revision
    AND ranked.newer_bytes > 8388608
    AND b.base_revision + b.step_count <= CASE b.field
      WHEN 'body' THEN p_body_revision ELSE p_title_revision END;
END;
$function$;


-- A guest's accepted batches are attributed right after the commit that
-- stored them: the commit functions take the account author only.
CREATE FUNCTION public.attribute_page_collaboration_guest(
  p_page_id uuid,
  p_batch_ids uuid[],
  p_guest_id uuid
)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  attributed integer;
BEGIN
  UPDATE public.page_collaboration_batches AS batch
  SET guest_id = p_guest_id
  WHERE batch.page_id = p_page_id
    AND batch.batch_id = ANY (p_batch_ids)
    AND batch.author_id IS NULL
    AND batch.guest_id IS NULL;
  GET DIAGNOSTICS attributed = ROW_COUNT;
  RETURN attributed;
END;
$function$;

REVOKE ALL ON FUNCTION public.attribute_page_collaboration_guest(uuid, uuid[], uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.attribute_page_collaboration_guest(uuid, uuid[], uuid)
  TO service_role;

-- 5. Daily statistics of a share. No IP address and no user agent: a visitor
--    is a keyed hash that changes every day, kept two days for deduplication.
CREATE TABLE public.share_daily_stats (
  share_id uuid NOT NULL REFERENCES public.view_shares(id) ON DELETE CASCADE,
  day date NOT NULL,
  views integer NOT NULL DEFAULT 0 CHECK (views >= 0),
  visitors integer NOT NULL DEFAULT 0 CHECK (visitors >= 0),
  guests_active integer NOT NULL DEFAULT 0 CHECK (guests_active >= 0),
  comments integer NOT NULL DEFAULT 0 CHECK (comments >= 0),
  edits integer NOT NULL DEFAULT 0 CHECK (edits >= 0),
  last_visit_at timestamp with time zone,
  PRIMARY KEY (share_id, day)
);

CREATE TABLE public.share_visitor_days (
  share_id uuid NOT NULL REFERENCES public.view_shares(id) ON DELETE CASCADE,
  day date NOT NULL,
  visitor_hash text NOT NULL CHECK (char_length(visitor_hash) BETWEEN 8 AND 160),
  PRIMARY KEY (share_id, day, visitor_hash)
);
CREATE INDEX share_visitor_days_day_idx ON public.share_visitor_days (day);

ALTER TABLE public.share_daily_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.share_visitor_days ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.share_daily_stats, public.share_visitor_days
  FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.share_daily_stats, public.share_visitor_days TO service_role;

COMMENT ON TABLE public.share_daily_stats IS
  'Visits and guest activity of a share link, per day (MIN-1065). Service role only.';
COMMENT ON TABLE public.share_visitor_days IS
  'Deduplication of the daily counters of a share (MIN-1065): keyed hashes only, purged after two days.';

-- One rendered view of a share. `visitors` counts a visitor hash once a day.
CREATE FUNCTION public.record_share_visit(p_share uuid, p_visitor_hash text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  today date := (pg_catalog.now() AT TIME ZONE 'UTC')::date;
  first_today integer := 0;
BEGIN
  IF p_share IS NULL OR p_visitor_hash IS NULL
     OR pg_catalog.char_length(p_visitor_hash) NOT BETWEEN 8 AND 160 THEN
    RAISE EXCEPTION 'share_visit_values_invalid' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.view_shares WHERE id = p_share) THEN
    RETURN;
  END IF;

  DELETE FROM public.share_visitor_days WHERE day < today - 2;

  INSERT INTO public.share_visitor_days (share_id, day, visitor_hash)
  VALUES (p_share, today, 'v:' || p_visitor_hash)
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS first_today = ROW_COUNT;

  INSERT INTO public.share_daily_stats (share_id, day, views, visitors, last_visit_at)
  VALUES (p_share, today, 1, first_today, pg_catalog.now())
  ON CONFLICT (share_id, day) DO UPDATE SET
    views = public.share_daily_stats.views + 1,
    visitors = public.share_daily_stats.visitors + first_today,
    last_visit_at = pg_catalog.now();
END;
$function$;

-- One guest gesture. A comment always counts; an edit counts once per guest,
-- page and day, and `guests_active` once per guest and day.
CREATE FUNCTION public.record_share_guest_activity(
  p_share uuid,
  p_guest uuid,
  p_kind text,
  p_page uuid DEFAULT NULL
)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  today date := (pg_catalog.now() AT TIME ZONE 'UTC')::date;
  first_guest integer := 0;
  first_edit integer := 0;
BEGIN
  IF p_share IS NULL OR p_guest IS NULL OR p_kind NOT IN ('comment', 'edit') THEN
    RAISE EXCEPTION 'share_activity_values_invalid' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.share_guests WHERE id = p_guest AND share_id = p_share
  ) THEN
    RETURN;
  END IF;

  INSERT INTO public.share_visitor_days (share_id, day, visitor_hash)
  VALUES (p_share, today, 'g:' || p_guest::text)
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS first_guest = ROW_COUNT;

  IF p_kind = 'edit' THEN
    INSERT INTO public.share_visitor_days (share_id, day, visitor_hash)
    VALUES (p_share, today, 'e:' || p_guest::text || ':' || COALESCE(p_page::text, ''))
    ON CONFLICT DO NOTHING;
    GET DIAGNOSTICS first_edit = ROW_COUNT;
  END IF;

  INSERT INTO public.share_daily_stats (share_id, day, guests_active, comments, edits)
  VALUES (p_share, today, first_guest,
    CASE WHEN p_kind = 'comment' THEN 1 ELSE 0 END, first_edit)
  ON CONFLICT (share_id, day) DO UPDATE SET
    guests_active = public.share_daily_stats.guests_active + first_guest,
    comments = public.share_daily_stats.comments
      + CASE WHEN p_kind = 'comment' THEN 1 ELSE 0 END,
    edits = public.share_daily_stats.edits + first_edit;
END;
$function$;

REVOKE ALL ON FUNCTION public.record_share_visit(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_share_visit(uuid, text) TO service_role;
REVOKE ALL ON FUNCTION public.record_share_guest_activity(uuid, uuid, text, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_share_guest_activity(uuid, uuid, text, uuid)
  TO service_role;

-- 6. Share changes join the permission audit trail.
ALTER TABLE public.project_permission_events
  DROP CONSTRAINT project_permission_events_kind_check;
ALTER TABLE public.project_permission_events
  ADD CONSTRAINT project_permission_events_kind_check CHECK (kind IN (
    'role_changed', 'ownership_transferred',
    'share_changed', 'share_disabled', 'share_guest_joined', 'share_guest_revoked')),
  ADD COLUMN share_id uuid,
  ADD COLUMN guest_id uuid;

COMMENT ON COLUMN public.project_permission_events.share_id IS
  'The share a share_* event is about (MIN-1065). No foreign key: the trail outlives the share.';

-- 7. Guarded writers.

-- Create or update the share of a page. The page row is locked so two
-- settings changes cannot interleave; `old_role`/`new_role` carry
-- "level:access" in the audit trail.
CREATE FUNCTION public.upsert_page_share_guarded(
  p_id uuid,
  p_page_id uuid,
  p_level text,
  p_access text,
  p_token text,
  p_token_lookup text,
  p_password_salt text,
  p_password_hash text,
  p_include_children boolean,
  p_actor uuid
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_share public.view_shares%ROWTYPE;
  v_project uuid;
  v_previous text;
  v_database boolean;
BEGIN
  IF p_page_id IS NULL OR p_level NOT IN ('password', 'public')
     OR p_access NOT IN ('read', 'comment', 'edit')
     OR (p_level = 'public' AND p_access <> 'read') THEN
    RAISE EXCEPTION 'page_share_values_invalid' USING ERRCODE = '22023';
  END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('page-share:' || p_page_id::text, 462));

  SELECT page.project_id, page.database_schema IS NOT NULL OR page.page_is_database
  INTO v_project, v_database
  FROM public.pages AS page
  WHERE page.id = p_page_id AND page.deleted_at IS NULL;
  IF v_project IS NULL THEN
    RETURN pg_catalog.jsonb_build_object('status', 'page_not_found');
  END IF;

  SELECT * INTO v_share FROM public.view_shares WHERE page_id = p_page_id FOR UPDATE;
  v_previous := CASE WHEN v_share.id IS NULL OR v_share.disabled_at IS NOT NULL
    THEN NULL ELSE v_share.level || ':' || v_share.access END;

  IF p_level = 'password' THEN
    IF p_password_salt IS NOT NULL AND p_password_hash IS NOT NULL THEN
      v_share.password_salt := p_password_salt;
      v_share.password_hash := p_password_hash;
    ELSIF v_share.id IS NULL OR v_share.password_salt IS NULL
        OR v_share.password_hash IS NULL THEN
      RETURN pg_catalog.jsonb_build_object('status', 'password_required');
    END IF;
  ELSE
    v_share.password_salt := NULL;
    v_share.password_hash := NULL;
  END IF;

  IF v_share.id IS NULL THEN
    IF p_token IS NULL THEN
      RAISE EXCEPTION 'page_share_values_invalid' USING ERRCODE = '22023';
    END IF;
    INSERT INTO public.view_shares (
      id, page_id, level, access, token, token_lookup, password_salt, password_hash,
      include_children, created_by)
    VALUES (
      COALESCE(p_id, gen_random_uuid()), p_page_id, p_level, p_access, p_token, p_token_lookup,
      v_share.password_salt, v_share.password_hash,
      -- Sharing a database always covers its entries.
      COALESCE(p_include_children, false) OR COALESCE(v_database, false), p_actor)
    RETURNING * INTO v_share;
  ELSE
    UPDATE public.view_shares SET
      level = p_level,
      access = p_access,
      password_salt = v_share.password_salt,
      password_hash = v_share.password_hash,
      include_children = COALESCE(p_include_children, include_children)
        OR COALESCE(v_database, false),
      -- A link enabled again after being disabled gets a new address when the
      -- caller supplies one: the old one was withdrawn on purpose.
      token = CASE WHEN disabled_at IS NOT NULL AND p_token IS NOT NULL
        THEN p_token ELSE token END,
      token_lookup = CASE WHEN disabled_at IS NOT NULL AND p_token IS NOT NULL
        THEN p_token_lookup ELSE token_lookup END,
      disabled_at = NULL
    WHERE id = v_share.id
    RETURNING * INTO v_share;
  END IF;

  IF v_previous IS DISTINCT FROM v_share.level || ':' || v_share.access THEN
    INSERT INTO public.project_permission_events (
      project_id, actor_id, kind, old_role, new_role, share_id)
    VALUES (v_project, p_actor, 'share_changed', v_previous,
      v_share.level || ':' || v_share.access, v_share.id);
  END IF;

  RETURN pg_catalog.jsonb_build_object('status', 'ok',
    'share', pg_catalog.to_jsonb(v_share));
END;
$function$;

-- Disable a share: the link stops answering, its guests lose their session
-- (the generation rotates), and its statistics stay.
CREATE FUNCTION public.disable_share_guarded(p_share_id uuid, p_actor uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_share public.view_shares%ROWTYPE;
  v_project uuid;
BEGIN
  SELECT * INTO v_share FROM public.view_shares WHERE id = p_share_id FOR UPDATE;
  IF v_share.id IS NULL THEN
    RETURN pg_catalog.jsonb_build_object('status', 'absent');
  END IF;
  IF v_share.disabled_at IS NOT NULL THEN
    RETURN pg_catalog.jsonb_build_object('status', 'disabled');
  END IF;
  v_project := COALESCE(
    (SELECT project_id FROM public.pages WHERE id = v_share.page_id),
    (SELECT project_id FROM public.views WHERE id = v_share.view_id));

  UPDATE public.view_shares SET disabled_at = pg_catalog.now() WHERE id = v_share.id;
  UPDATE public.share_guests SET revoked_at = pg_catalog.now()
  WHERE share_id = v_share.id AND revoked_at IS NULL;

  IF v_project IS NOT NULL THEN
    INSERT INTO public.project_permission_events (
      project_id, actor_id, kind, old_role, share_id)
    VALUES (v_project, p_actor, 'share_disabled',
      v_share.level || ':' || v_share.access, v_share.id);
  END IF;
  RETURN pg_catalog.jsonb_build_object('status', 'disabled');
END;
$function$;

-- Open a guest session on a share. The share row is locked, so the session is
-- opened at the generation that is current when it is stored, and the number
-- of live guests of one share stays bounded.
CREATE FUNCTION public.create_share_guest_guarded(
  p_id uuid,
  p_share_id uuid,
  p_generation bigint,
  p_display_name text,
  p_session_token_hash text,
  p_user_id uuid,
  p_max_guests integer
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_share public.view_shares%ROWTYPE;
  v_project uuid;
  v_live integer;
  v_guest public.share_guests%ROWTYPE;
BEGIN
  IF p_id IS NULL OR p_share_id IS NULL
     OR p_display_name IS NULL OR pg_catalog.char_length(p_display_name) = 0
     OR p_session_token_hash !~ '^[a-f0-9]{64}$' THEN
    RAISE EXCEPTION 'share_guest_values_invalid' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_share FROM public.view_shares WHERE id = p_share_id FOR UPDATE;
  IF v_share.id IS NULL OR v_share.disabled_at IS NOT NULL OR v_share.page_id IS NULL
     OR v_share.level <> 'password' OR v_share.access = 'read' THEN
    RETURN pg_catalog.jsonb_build_object('status', 'share_closed');
  END IF;
  IF v_share.generation IS DISTINCT FROM p_generation THEN
    RETURN pg_catalog.jsonb_build_object('status', 'stale');
  END IF;

  SELECT page.project_id INTO v_project
  FROM public.pages AS page
  JOIN public.projects AS project ON project.id = page.project_id
  WHERE page.id = v_share.page_id AND page.deleted_at IS NULL AND project.deleted_at IS NULL;
  IF v_project IS NULL THEN
    RETURN pg_catalog.jsonb_build_object('status', 'share_closed');
  END IF;

  SELECT pg_catalog.count(*) INTO v_live FROM public.share_guests
  WHERE share_id = v_share.id AND revoked_at IS NULL AND generation = v_share.generation;
  IF v_live >= GREATEST(COALESCE(p_max_guests, 1), 1) THEN
    RETURN pg_catalog.jsonb_build_object('status', 'too_many_guests');
  END IF;

  INSERT INTO public.share_guests (
    id, share_id, project_id, display_name, session_token_hash, generation, user_id)
  VALUES (p_id, v_share.id, v_project, p_display_name, p_session_token_hash,
    v_share.generation, p_user_id)
  RETURNING * INTO v_guest;

  INSERT INTO public.project_permission_events (
    project_id, actor_id, kind, new_role, share_id, guest_id)
  VALUES (v_project, p_user_id, 'share_guest_joined', v_share.access, v_share.id, v_guest.id);

  RETURN pg_catalog.jsonb_build_object('status', 'ok',
    'guest', pg_catalog.jsonb_build_object(
      'id', v_guest.id, 'share_id', v_guest.share_id, 'project_id', v_guest.project_id,
      'generation', v_guest.generation, 'created_at', v_guest.created_at));
END;
$function$;

-- Remove a guest from a share. `p_actor` is the member who removes them, or
-- null when the guest leaves on their own.
CREATE FUNCTION public.revoke_share_guest_guarded(
  p_guest_id uuid,
  p_share_id uuid,
  p_actor uuid
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_guest public.share_guests%ROWTYPE;
BEGIN
  SELECT * INTO v_guest FROM public.share_guests
  WHERE id = p_guest_id AND share_id = p_share_id FOR UPDATE;
  IF v_guest.id IS NULL THEN
    RETURN pg_catalog.jsonb_build_object('status', 'absent');
  END IF;
  IF v_guest.revoked_at IS NOT NULL THEN
    RETURN pg_catalog.jsonb_build_object('status', 'revoked');
  END IF;
  UPDATE public.share_guests SET revoked_at = pg_catalog.now() WHERE id = v_guest.id;
  INSERT INTO public.project_permission_events (
    project_id, actor_id, kind, share_id, guest_id)
  VALUES (v_guest.project_id, p_actor, 'share_guest_revoked', v_guest.share_id, v_guest.id);
  RETURN pg_catalog.jsonb_build_object('status', 'revoked');
END;
$function$;

REVOKE ALL ON FUNCTION public.upsert_page_share_guarded(
  uuid, uuid, text, text, text, text, text, text, boolean, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_page_share_guarded(
  uuid, uuid, text, text, text, text, text, text, boolean, uuid) TO service_role;
REVOKE ALL ON FUNCTION public.disable_share_guarded(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.disable_share_guarded(uuid, uuid) TO service_role;
REVOKE ALL ON FUNCTION public.create_share_guest_guarded(
  uuid, uuid, bigint, text, text, uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_share_guest_guarded(
  uuid, uuid, bigint, text, text, uuid, integer) TO service_role;
REVOKE ALL ON FUNCTION public.revoke_share_guest_guarded(uuid, uuid, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_share_guest_guarded(uuid, uuid, uuid) TO service_role;

COMMIT;
