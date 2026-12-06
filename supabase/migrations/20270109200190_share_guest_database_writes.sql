-- MIN-1065: a share guest whose link grants `edit` writes the databases of
-- the shared branch: cells, entries and columns.
--
-- The three functions that write a database's grid checked project membership
-- of an account. Each gains `p_guest_id`: with it, the writer is a live guest
-- session of an `edit` link of this project (the caller has checked that the
-- page is inside the link's branch), and the rows name the guest as their
-- last writer. Without it they behave exactly as before, so the previous
-- release, which never passes the argument, keeps working.
BEGIN;

CREATE FUNCTION public.lock_live_page_writer_access(
  p_project_id uuid, p_actor_id uuid, p_guest_id uuid
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF p_guest_id IS NULL THEN
    RETURN public.lock_live_project_actor_access(p_project_id, p_actor_id);
  END IF;
  -- A guest write never also names an account.
  IF p_actor_id IS NOT NULL THEN
    RETURN false;
  END IF;
  PERFORM project.id FROM public.projects AS project
    WHERE project.id = p_project_id AND project.deleted_at IS NULL
    FOR SHARE;
  IF NOT FOUND THEN
    RETURN false;
  END IF;
  -- Locked until the write commits: a link that is disabled, downgraded or
  -- given a new password, and a guest who is removed, wait for it or stop it.
  PERFORM guest.id
    FROM public.share_guests AS guest
    JOIN public.view_shares AS share ON share.id = guest.share_id
    WHERE guest.id = p_guest_id
      AND guest.project_id = p_project_id
      AND guest.revoked_at IS NULL
      AND guest.generation = share.generation
      AND share.page_id IS NOT NULL
      AND share.disabled_at IS NULL
      AND share.level = 'password'
      AND share.access = 'edit'
    FOR SHARE OF guest, share;
  RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION public.lock_live_page_writer_access(uuid, uuid, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lock_live_page_writer_access(uuid, uuid, uuid) TO service_role;

DROP FUNCTION public.update_page_database_guarded(uuid, uuid, uuid, jsonb);
CREATE FUNCTION public.update_page_database_guarded(p_project_id uuid, p_page_id uuid, p_actor_id uuid, p_input jsonb, p_guest_id uuid DEFAULT NULL)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  target public.pages%ROWTYPE;
  container public.pages%ROWTYPE;
  parent uuid;
BEGIN
  IF NOT public.lock_live_page_writer_access(p_project_id, p_actor_id, p_guest_id) THEN
    RETURN jsonb_build_object('status', 'not_found');
  END IF;
  IF EXISTS(SELECT 1 FROM public.pages WHERE id=p_page_id AND encryption_version>0) THEN
    RAISE EXCEPTION 'page_content_legacy_writer_refused' USING ERRCODE='23514';
  END IF;
  SELECT parent_id INTO parent FROM public.pages WHERE id = p_page_id AND project_id = p_project_id AND deleted_at IS NULL;
  IF p_input->>'operation' IN ('value', 'values') THEN
    SELECT * INTO container FROM public.pages WHERE id = parent AND deleted_at IS NULL FOR UPDATE;
    IF container.database_schema IS NULL THEN RETURN jsonb_build_object('status', 'not_found'); END IF;
  END IF;
  SELECT * INTO target FROM public.pages WHERE id = p_page_id AND project_id = p_project_id AND deleted_at IS NULL FOR UPDATE;
  IF target.id IS NULL THEN RETURN jsonb_build_object('status', 'not_found'); END IF;
  IF p_input->>'operation' = 'schema' THEN
    IF target.database_schema IS NULL THEN RETURN jsonb_build_object('status', 'not_found'); END IF;
    IF target.database_revision <> (p_input->>'revision')::integer THEN
      RETURN jsonb_build_object('status', 'conflict'); END IF;
    UPDATE public.pages SET database_schema = p_input->'schema',
      database_title_name = CASE WHEN p_input ? 'titleName' THEN p_input->>'titleName' ELSE database_title_name END,
      updated_by = p_actor_id, updated_guest_id = p_guest_id,
      updated_kind = CASE WHEN p_input->>'kind' = 'agent' THEN 'agent' ELSE 'human' END, updated_api_key_id = CASE WHEN p_input->>'kind' = 'agent' THEN (p_input->>'mcpKeyId')::uuid ELSE NULL END WHERE id = p_page_id;
  ELSIF p_input->>'operation' = 'value' THEN
    IF target.parent_id IS DISTINCT FROM container.id OR NOT EXISTS (
      SELECT 1 FROM jsonb_array_elements(container.database_schema) p WHERE p->>'id' = p_input->>'propertyId' AND p->>'type' NOT IN ('created_at', 'updated_at', 'created_by', 'updated_by')
    ) THEN RETURN jsonb_build_object('status', 'conflict'); END IF;
    IF coalesce(target.property_values->(p_input->>'propertyId'), 'null'::jsonb) IS DISTINCT FROM p_input->'expected' THEN
      RETURN jsonb_build_object('status', 'conflict'); END IF;
    UPDATE public.pages SET property_values = property_values || jsonb_build_object(p_input->>'propertyId', p_input->'value'),
      updated_by = p_actor_id, updated_guest_id = p_guest_id, updated_kind = CASE WHEN p_input->>'kind' = 'agent' THEN 'agent' ELSE 'human' END, updated_api_key_id = CASE WHEN p_input->>'kind' = 'agent' THEN (p_input->>'mcpKeyId')::uuid ELSE NULL END WHERE id = p_page_id;
  ELSIF p_input->>'operation' = 'values' THEN
    IF jsonb_typeof(p_input->'values') IS DISTINCT FROM 'object' OR jsonb_typeof(p_input->'expected') IS DISTINCT FROM 'object'
       OR p_input->'values' = '{}'::jsonb THEN
      RAISE EXCEPTION 'Invalid entry values' USING ERRCODE = '22023';
    END IF;
    IF target.parent_id IS DISTINCT FROM container.id OR EXISTS (
      SELECT 1 FROM jsonb_object_keys(p_input->'values') k WHERE NOT EXISTS (
        SELECT 1 FROM jsonb_array_elements(container.database_schema) p WHERE p->>'id' = k AND p->>'type' NOT IN ('created_at', 'updated_at', 'created_by', 'updated_by'))
    ) THEN RETURN jsonb_build_object('status', 'conflict'); END IF;
    IF EXISTS (
      SELECT 1 FROM jsonb_object_keys(p_input->'values') k
      WHERE NOT (p_input->'expected' ? k)
        OR coalesce(target.property_values->k, 'null'::jsonb) IS DISTINCT FROM p_input->'expected'->k
    ) THEN RETURN jsonb_build_object('status', 'conflict'); END IF;
    UPDATE public.pages SET property_values = property_values || p_input->'values',
      updated_by = p_actor_id, updated_guest_id = p_guest_id, updated_kind = CASE WHEN p_input->>'kind' = 'agent' THEN 'agent' ELSE 'human' END, updated_api_key_id = CASE WHEN p_input->>'kind' = 'agent' THEN (p_input->>'mcpKeyId')::uuid ELSE NULL END WHERE id = p_page_id;
  ELSE RAISE EXCEPTION 'Unknown operation' USING ERRCODE = '22023'; END IF;
  RETURN jsonb_build_object('status', 'updated');
END;
$function$;
REVOKE ALL ON FUNCTION public.update_page_database_guarded(uuid, uuid, uuid, jsonb, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_page_database_guarded(uuid, uuid, uuid, jsonb, uuid) TO service_role;

DROP FUNCTION public.convert_page_database_guarded(uuid, uuid, uuid, jsonb);
CREATE FUNCTION public.convert_page_database_guarded(p_project_id uuid, p_page_id uuid, p_actor_id uuid, p_input jsonb, p_guest_id uuid DEFAULT NULL)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  target public.pages%ROWTYPE;
  source jsonb;
  replacement jsonb;
  target_type text := p_input->>'targetType';
  column_id text := p_input->>'propertyId';
  column_name text;
  snapshot jsonb;
  token text;
  item record;
  converted jsonb;
  converted_cells jsonb := '{}';
  choices jsonb := '[]';
  choice_id text;
  bad_count integer := 0;
  total_count integer := 0;
  previous_guard text;
BEGIN
  IF NOT public.lock_live_page_writer_access(p_project_id, p_actor_id, p_guest_id) THEN
    RETURN jsonb_build_object('status', 'not_found');
  END IF;
  IF EXISTS(SELECT 1 FROM public.pages WHERE id=p_page_id AND encryption_version>0) THEN
    RAISE EXCEPTION 'page_content_legacy_writer_refused' USING ERRCODE='23514';
  END IF;
  SELECT * INTO target FROM public.pages WHERE id = p_page_id AND project_id = p_project_id AND deleted_at IS NULL FOR UPDATE;
  IF target.database_schema IS NULL THEN RETURN jsonb_build_object('status', 'not_found'); END IF;
  IF target.database_revision IS DISTINCT FROM (p_input->>'revision')::integer THEN RETURN jsonb_build_object('status', 'conflict'); END IF;
  SELECT p INTO source FROM jsonb_array_elements(target.database_schema) p WHERE p->>'id' = column_id;
  column_name := btrim(coalesce(p_input->>'name', source->>'name'));
  IF source IS NULL OR target_type IS NULL OR target_type NOT IN ('text','number','select','multi_select','date','checkbox','people','created_at','updated_at','created_by','updated_by') OR
     length(column_name) NOT BETWEEN 1 AND 80 OR jsonb_typeof(p_input->'preview') IS DISTINCT FROM 'boolean' THEN
    RAISE EXCEPTION 'Invalid column conversion' USING ERRCODE = '22023';
  END IF;
  -- Value edits use the same parent lock. Child locks also serialize direct writes.
  PERFORM id FROM public.pages WHERE parent_id = p_page_id ORDER BY id FOR UPDATE;
  SELECT coalesce(jsonb_agg(jsonb_build_array(id, property_values->column_id, created_at) || CASE WHEN source->>'type' = 'updated_at' THEN jsonb_build_array(updated_at) ELSE '[]'::jsonb END ORDER BY id), '[]') INTO snapshot
    FROM public.pages WHERE parent_id = p_page_id;
  token := md5(jsonb_build_array(p_page_id, target.database_revision, column_id, target_type, column_name, snapshot)::text);
  IF NOT (p_input->>'preview')::boolean AND token IS DISTINCT FROM p_input->>'token' THEN RETURN jsonb_build_object('status', 'conflict'); END IF;
  IF source->>'type' IN ('select','multi_select') AND target_type IN ('select','multi_select') THEN choices := coalesce(source->'options', '[]'); END IF;
  FOR item IN SELECT id, CASE WHEN source->>'type' = 'created_at' THEN to_jsonb(to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) WHEN source->>'type' = 'updated_at' THEN to_jsonb(to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) WHEN source->>'type' IN ('created_by', 'updated_by') THEN NULL ELSE property_values->column_id END AS cell FROM public.pages WHERE parent_id = p_page_id ORDER BY id LOOP
    total_count := total_count + 1;
    converted := public.convert_database_cell(source, target_type, item.cell);
    IF target_type IN ('select','multi_select') AND source->>'type' NOT IN ('select','multi_select') AND converted IS NOT NULL AND converted <> 'null'::jsonb THEN
      SELECT o->>'id' INTO choice_id FROM jsonb_array_elements(choices) o WHERE lower(o->>'name') = lower(converted #>> '{}');
      IF choice_id IS NULL THEN
        IF jsonb_array_length(choices) >= 100 THEN converted := NULL;
        ELSE
          -- Stable IDs let edits queued after the preview reference the committed options.
          choice_id := md5(token || ':' || lower(converted #>> '{}'))::uuid::text;
          choices := choices || jsonb_build_array(jsonb_build_object('id',choice_id,'name',converted #>> '{}','color','#3b82f6'));
        END IF;
      END IF;
      IF converted IS NOT NULL THEN converted := CASE WHEN target_type = 'select' THEN to_jsonb(choice_id) ELSE jsonb_build_array(choice_id) END; END IF;
    END IF;
    IF converted IS NULL THEN bad_count := bad_count + 1; END IF;
    converted_cells := converted_cells || jsonb_build_object(item.id::text, converted);
  END LOOP;
  replacement := (CASE WHEN target_type = 'number' THEN source - 'options' ELSE source - 'options' - 'number_format' - 'currency' END) || jsonb_build_object('name',column_name,'type',target_type);
  IF target_type IN ('select','multi_select') THEN replacement := replacement || jsonb_build_object('options',choices); END IF;
  IF (p_input->>'preview')::boolean OR (bad_count > 0 AND coalesce(p_input->>'confirmLoss','false') <> 'true') THEN
    RETURN jsonb_build_object('status','preview','totalCount',total_count,'incompatibleCount',bad_count,'token',token,'column',replacement,'values',converted_cells);
  END IF;
  IF source->>'type' = target_type THEN
    UPDATE public.pages SET database_schema = (SELECT jsonb_agg(CASE WHEN p->>'id' = column_id THEN replacement ELSE p END ORDER BY ordinal) FROM jsonb_array_elements(database_schema) WITH ORDINALITY a(p,ordinal)),
      updated_by = p_actor_id, updated_guest_id = p_guest_id, updated_kind = CASE WHEN p_input->>'kind' = 'agent' THEN 'agent' ELSE 'human' END,
      updated_api_key_id = CASE WHEN p_input->>'kind' = 'agent' THEN (p_input->>'mcpKeyId')::uuid ELSE NULL END WHERE id = p_page_id;
    RETURN jsonb_build_object('status','updated','values',converted_cells);
  END IF;
  -- Remove the old representation before installing the new schema, in one transaction.
  UPDATE public.pages SET property_values = property_values - column_id,
    updated_by = p_actor_id, updated_guest_id = p_guest_id, updated_kind = CASE WHEN p_input->>'kind' = 'agent' THEN 'agent' ELSE 'human' END,
    updated_api_key_id = CASE WHEN p_input->>'kind' = 'agent' THEN (p_input->>'mcpKeyId')::uuid ELSE NULL END WHERE parent_id = p_page_id AND property_values ? column_id;
  previous_guard := current_setting('minddy.database_conversion', true);
  PERFORM set_config('minddy.database_conversion',p_page_id::text || ':' || column_id,true);
  UPDATE public.pages SET database_schema = (SELECT jsonb_agg(CASE WHEN p->>'id' = column_id THEN replacement ELSE p END ORDER BY ordinal) FROM jsonb_array_elements(database_schema) WITH ORDINALITY a(p,ordinal)),
    updated_by = p_actor_id, updated_guest_id = p_guest_id, updated_kind = CASE WHEN p_input->>'kind' = 'agent' THEN 'agent' ELSE 'human' END,
    updated_api_key_id = CASE WHEN p_input->>'kind' = 'agent' THEN (p_input->>'mcpKeyId')::uuid ELSE NULL END WHERE id = p_page_id;
  PERFORM set_config('minddy.database_conversion',coalesce(previous_guard,''),true);
  IF target_type NOT IN ('created_at', 'updated_at', 'created_by', 'updated_by') THEN
    UPDATE public.pages SET property_values = property_values || jsonb_build_object(column_id, converted_cells->id::text),
      updated_by = p_actor_id, updated_guest_id = p_guest_id, updated_kind = CASE WHEN p_input->>'kind' = 'agent' THEN 'agent' ELSE 'human' END,
      updated_api_key_id = CASE WHEN p_input->>'kind' = 'agent' THEN (p_input->>'mcpKeyId')::uuid ELSE NULL END WHERE parent_id = p_page_id AND converted_cells->id::text <> 'null'::jsonb;
  END IF;
  RETURN jsonb_build_object('status','updated','values',converted_cells);
END;
$function$;
REVOKE ALL ON FUNCTION public.convert_page_database_guarded(uuid, uuid, uuid, jsonb, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.convert_page_database_guarded(uuid, uuid, uuid, jsonb, uuid) TO service_role;

DROP FUNCTION public.commit_page_content_batch(uuid, uuid, uuid, jsonb, jsonb, uuid[], text, uuid);
CREATE FUNCTION public.commit_page_content_batch(
  p_project_id uuid, p_actor_id uuid, p_parent_id uuid,
  p_expected jsonb, p_updates jsonb, p_expected_children uuid[] DEFAULT NULL,
  p_kind text DEFAULT 'human', p_mcp_key_id uuid DEFAULT NULL,
  p_guest_id uuid DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE expected jsonb;
  item jsonb;
  current_row public.pages%ROWTYPE;
  child_ids uuid[];
  expected_ids uuid[] := '{}';
BEGIN
  IF NOT public.lock_live_page_writer_access(p_project_id,p_actor_id,p_guest_id) THEN
    RETURN jsonb_build_object('status','not_found');
  END IF;
  IF jsonb_typeof(p_expected) IS DISTINCT FROM 'array' OR
      jsonb_typeof(p_updates) IS DISTINCT FROM 'array' OR
      jsonb_array_length(p_expected) NOT BETWEEN 1 AND 1001 OR
      jsonb_array_length(p_updates) NOT BETWEEN 1 AND 1001 OR
      p_kind NOT IN ('human','agent') THEN
    RAISE EXCEPTION 'Invalid encrypted page batch' USING ERRCODE='22023';
  END IF;
  -- The parent lock serializes new entries with schema and type conversions.
  PERFORM id FROM public.pages WHERE id=p_parent_id AND
    project_id=p_project_id AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('status','not_found'); END IF;
  SELECT array_agg(id ORDER BY id) INTO child_ids FROM public.pages
    WHERE parent_id=p_parent_id AND project_id=p_project_id;
  IF p_expected_children IS NOT NULL AND
      coalesce(child_ids,'{}'::uuid[]) <> p_expected_children THEN
    RETURN jsonb_build_object('status','conflict');
  END IF;
  PERFORM id FROM public.pages WHERE id IN (
    SELECT (value->>'id')::uuid FROM jsonb_array_elements(p_expected))
    AND project_id=p_project_id ORDER BY id FOR UPDATE;
  FOR expected IN SELECT value FROM jsonb_array_elements(p_expected) LOOP
    IF (expected->>'id')::uuid = ANY(expected_ids) THEN
      RAISE EXCEPTION 'Duplicate expected page' USING ERRCODE='22023';
    END IF;
    expected_ids := array_append(expected_ids,(expected->>'id')::uuid);
    SELECT * INTO current_row FROM public.pages
      WHERE id=(expected->>'id')::uuid AND project_id=p_project_id;
    -- Trashed entries retain cells and must migrate with their database schema
    -- so a later restore cannot revive a stale or unsealed value.
    IF current_row.id IS NULL OR
        current_row.encryption_version < 1 OR
        current_row.content_revision IS DISTINCT FROM (expected->>'revision')::bigint OR
        current_row.database_revision IS DISTINCT FROM (expected->>'databaseRevision')::integer OR
        current_row.version IS DISTINCT FROM (expected->>'version')::integer OR
        current_row.parent_id IS DISTINCT FROM (expected->>'parentId')::uuid THEN
      RETURN jsonb_build_object('status','conflict');
    END IF;
  END LOOP;
  FOR item IN SELECT value FROM jsonb_array_elements(p_updates) LOOP
    IF NOT (item->>'id')::uuid = ANY(expected_ids) OR
        jsonb_typeof(item->'ciphertext') IS DISTINCT FROM 'string' OR
        (item->>'keyVersion')::integer < 1 OR
        jsonb_typeof(item->'isDatabase') IS DISTINCT FROM 'boolean' OR
        jsonb_typeof(item->'hasValues') IS DISTINCT FROM 'boolean' OR
        jsonb_typeof(item->'isBlank') IS DISTINCT FROM 'boolean' THEN
      RAISE EXCEPTION 'Invalid encrypted page update' USING ERRCODE='22023';
    END IF;
    UPDATE public.pages SET
      encrypted_content=item->>'ciphertext',
      encryption_version=(item->>'keyVersion')::integer,
      title=NULL, icon=NULL, content=NULL, database_schema=NULL,
      database_title_name=NULL, property_values=NULL, search_text=NULL,
      page_is_database=(item->>'isDatabase')::boolean,
      page_has_values=(item->>'hasValues')::boolean,
      page_is_blank=(item->>'isBlank')::boolean,
      database_revision=(item->>'databaseRevision')::integer,
      updated_by=p_actor_id, updated_guest_id=p_guest_id, updated_kind=p_kind,
      updated_api_key_id=CASE WHEN p_kind='agent' THEN p_mcp_key_id ELSE NULL END
    WHERE id=(item->>'id')::uuid;
  END LOOP;
  RETURN jsonb_build_object('status','updated');
END;
$$;
REVOKE ALL ON FUNCTION public.commit_page_content_batch(
  uuid, uuid, uuid, jsonb, jsonb, uuid[], text, uuid, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.commit_page_content_batch(
  uuid, uuid, uuid, jsonb, jsonb, uuid[], text, uuid, uuid) TO service_role;

COMMIT;
