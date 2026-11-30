-- The attachment library (MIN-1044) lists every file a person can see. Ticket
-- resources and page files have a row; an image written into a text, a
-- notebook image and a Numo file do not: the object sits in the `attachments`
-- bucket and only an encrypted text or message names it.
--
-- `file_references` is the index of those rowless objects: one line per
-- (object, element that cites it). The server fills it by reading the texts
-- changed since its last pass (`lib/server/file-references.ts`), so it holds
-- opaque paths and ids only, never a name or a text.

BEGIN;

CREATE TABLE public.file_references (
  storage_path text NOT NULL,
  -- Who may open the object, read from its path: the members of a project
  -- (`projects/<id>/<uuid>`) or one account (`chat/<id>/<uuid>`).
  object_project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  object_owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  source_kind text NOT NULL,
  source_id uuid NOT NULL,
  -- The project of the citing element; null for the notebook and Numo.
  source_project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  origin text NOT NULL,
  -- Known for Numo files only; an image written into a text is a bitmap
  -- whose stored type may be the ciphertext's.
  mime_type text,
  indexed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (source_kind, source_id, storage_path),
  CONSTRAINT file_references_source_kind_ck CHECK (source_kind IN (
    'issue', 'objective', 'comment', 'page_comment', 'feedback_post',
    'routine', 'scratchpad', 'numo_message')),
  CONSTRAINT file_references_origin_ck CHECK (origin IN (
    'inline', 'numo_upload', 'numo_generated')),
  CONSTRAINT file_references_scope_ck CHECK (
    (object_project_id IS NOT NULL AND object_owner_id IS NULL
      AND storage_path ~ ('^projects/' || object_project_id::text || '/[0-9a-f-]{36}$'))
    OR
    (object_owner_id IS NOT NULL AND object_project_id IS NULL
      AND storage_path ~ ('^chat/' || object_owner_id::text || '/[0-9a-f-]{36}$')))
);
CREATE INDEX file_references_object_project
  ON public.file_references(object_project_id, storage_path)
  WHERE object_project_id IS NOT NULL;
CREATE INDEX file_references_object_owner
  ON public.file_references(object_owner_id, storage_path)
  WHERE object_owner_id IS NOT NULL;
CREATE INDEX file_references_storage_path ON public.file_references(storage_path);
CREATE INDEX file_references_source_project
  ON public.file_references(source_project_id)
  WHERE source_project_id IS NOT NULL;

ALTER TABLE public.file_references ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.file_references FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.file_references TO service_role;
COMMENT ON TABLE public.file_references IS
  'Uploads without a row and the elements that cite them (MIN-1044). Service role only.';

-- How far each source has been read for one project or one account.
CREATE TABLE public.file_reference_cursors (
  source_kind text NOT NULL,
  scope_id uuid NOT NULL,
  scanned_until timestamptz NOT NULL,
  PRIMARY KEY (source_kind, scope_id)
);
ALTER TABLE public.file_reference_cursors ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.file_reference_cursors FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.file_reference_cursors TO service_role;
COMMENT ON TABLE public.file_reference_cursors IS
  'Progress of the file reference index per source and scope (MIN-1044). Service role only.';

-- The indexed objects one reader may open, newest first, with what only the
-- Storage catalog knows: when the object arrived and how large it is. The
-- `storage` schema is not exposed to PostgREST, hence a function.
--
-- An object that also has an `attachments` row is left to that row: the
-- library reads it there, with its name. The logical size of an encrypted
-- object comes from its server-written metadata, as the storage quota reads it.
CREATE FUNCTION public.library_indexed_objects(
  p_projects uuid[], p_owner uuid, p_origins text[],
  p_before timestamptz DEFAULT NULL, p_limit integer DEFAULT 100,
  p_offset integer DEFAULT 0
) RETURNS TABLE(storage_path text, created_at timestamptz, size_bytes bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT o.name, o.created_at,
    CASE WHEN EXISTS (
        SELECT 1 FROM public.attachment_object_encrypted e WHERE e.path = o.name
      ) THEN CASE WHEN o.user_metadata->>'minddy_logical_size' ~ '^[0-9]{1,10}$'
        THEN (o.user_metadata->>'minddy_logical_size')::bigint END
      ELSE public.storage_object_size_bytes(o.metadata) END
  FROM storage.objects o
  WHERE o.bucket_id = 'attachments'
    AND o.name IN (
      SELECT r.storage_path FROM public.file_references r
      WHERE r.origin = ANY(p_origins)
        AND (r.object_project_id = ANY(p_projects) OR r.object_owner_id = p_owner))
    AND NOT EXISTS (
      SELECT 1 FROM public.attachments a WHERE a.storage_path = o.name)
    AND (p_before IS NULL OR o.created_at <= p_before)
  ORDER BY o.created_at DESC, o.name COLLATE "C" DESC
  LIMIT LEAST(GREATEST(p_limit, 1), 500) OFFSET GREATEST(p_offset, 0)
$$;
REVOKE ALL ON FUNCTION public.library_indexed_objects(uuid[], uuid, text[], timestamptz, integer, integer)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.library_indexed_objects(uuid[], uuid, text[], timestamptz, integer, integer)
  TO service_role;

COMMIT;
