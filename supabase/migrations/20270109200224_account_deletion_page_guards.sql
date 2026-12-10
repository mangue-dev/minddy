-- MIN-1106: deleting an account is not blocked by page guards.
--
-- GoTrue deletes the auth user; foreign keys then set `created_by`,
-- `updated_by`, `deleted_by` (pages) and `author_id`, `resolved_by`,
-- `api_key_id` (page comments) to NULL. Two BEFORE UPDATE guards refused
-- those cascaded updates: the page writer guard (GoTrue's role is not the
-- service role once page encryption is active) and the live-page guard of
-- comments (a comment on a page in the trash). Both now let through a nested
-- update that only clears those columns.

CREATE OR REPLACE FUNCTION public.only_clears_columns(
  p_old jsonb, p_new jsonb, p_columns text[], p_ignored text[]
) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$
  SELECT (p_new - p_columns - p_ignored) = (p_old - p_columns - p_ignored)
    AND NOT EXISTS (
      SELECT 1 FROM pg_catalog.unnest(p_columns) AS c(name)
      WHERE p_new -> c.name IS DISTINCT FROM p_old -> c.name
        AND p_new -> c.name <> 'null'::jsonb
    );
$$;
-- A pure comparison, left executable by every role: the comment guard is not
-- a definer and runs as GoTrue's role during the cascade.

CREATE OR REPLACE FUNCTION public.guard_page_content()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE parent_kind boolean;
  parent_project uuid;
  sealed boolean := NEW.encryption_version > 0 AND
  NEW.encrypted_content IS NOT NULL AND NEW.title IS NULL AND
  NEW.icon IS NULL AND NEW.content IS NULL AND
  NEW.database_schema IS NULL AND NEW.database_title_name IS NULL AND
  NEW.property_values IS NULL AND NEW.search_text IS NULL;
BEGIN
  -- Account deletion: the ON DELETE SET NULL cascade from auth.users runs as
  -- GoTrue's role and only clears who wrote the page (MIN-1106).
  IF TG_OP = 'UPDATE' AND pg_catalog.pg_trigger_depth() > 1
     AND public.only_clears_columns(pg_catalog.to_jsonb(OLD), pg_catalog.to_jsonb(NEW),
       ARRAY['created_by', 'updated_by', 'deleted_by'], ARRAY['updated_at']) THEN
    RETURN NEW;
  END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('page-content-activation',591));
  IF TG_OP='UPDATE' THEN
    NEW.content_revision := OLD.content_revision+1;
    IF NEW.id IS DISTINCT FROM OLD.id OR
        NEW.project_id IS DISTINCT FROM OLD.project_id THEN
      RAISE EXCEPTION 'page_content_scope_immutable' USING ERRCODE='23514';
    END IF;
    IF NEW.encryption_version < OLD.encryption_version OR
        OLD.encryption_version>0 AND NOT sealed THEN
      RAISE EXCEPTION 'page_content_downgrade' USING ERRCODE='23514';
    END IF;
    IF OLD.encryption_version>0 AND
        (NEW.database_revision < OLD.database_revision OR
         NEW.database_revision > OLD.database_revision+1) THEN
      RAISE EXCEPTION 'page_database_revision_invalid' USING ERRCODE='23514';
    END IF;
  END IF;
  IF NEW.encryption_version<0 OR
      NEW.encryption_version=0 AND NEW.encrypted_content IS NOT NULL OR
      NEW.encryption_version>0 AND NOT sealed OR
      sealed AND COALESCE((NEW.encrypted_content::jsonb->>'keyVersion')::integer
        <>NEW.encryption_version,true) THEN
    RAISE EXCEPTION 'page_content_state_invalid' USING ERRCODE='23514';
  END IF;
  IF NOT sealed THEN
    NEW.page_is_database := NEW.database_schema IS NOT NULL;
    NEW.page_has_values := NEW.property_values <> '{}'::jsonb;
    NEW.page_is_blank := NEW.database_schema IS NULL AND
      NEW.property_values = '{}'::jsonb AND btrim(NEW.title) = '' AND
      NEW.icon IS NULL AND (NEW.content->'content' IS NULL OR
        jsonb_typeof(NEW.content->'content') = 'array' AND
        (jsonb_array_length(NEW.content->'content') = 0 OR
          jsonb_array_length(NEW.content->'content') = 1 AND
          NEW.content->'content'->0->>'type' = 'paragraph' AND
          (NEW.content->'content'->0->'content' IS NULL OR
           NEW.content->'content'->0->'content' = '[]'::jsonb)));
  END IF;
  IF NOT sealed AND EXISTS(
    SELECT 1 FROM public.page_content_encryption_scope) THEN
    RAISE EXCEPTION 'page_content_requires_encryption' USING ERRCODE='23514';
  END IF;
  IF EXISTS(SELECT 1 FROM public.page_content_encryption_scope) AND
      coalesce(auth.role(),'') <> 'service_role' AND
      session_user NOT IN ('postgres','supabase_admin') THEN
    RAISE EXCEPTION 'page_content_service_writer_required' USING ERRCODE='42501';
  END IF;
  IF sealed AND NEW.parent_id IS NOT NULL THEN
    IF TG_OP='INSERT' THEN
      SELECT p.page_is_database,p.project_id INTO parent_kind,parent_project
        FROM public.pages p
        WHERE p.id=NEW.parent_id FOR SHARE;
    ELSE
      SELECT p.page_is_database,p.project_id INTO parent_kind,parent_project
        FROM public.pages p
        WHERE p.id=NEW.parent_id;
    END IF;
    IF parent_project IS DISTINCT FROM NEW.project_id THEN
      RAISE EXCEPTION 'page_parent_scope_invalid' USING ERRCODE='23514';
    END IF;
    IF NEW.page_is_database AND parent_kind THEN
      RAISE EXCEPTION 'nested_page_database' USING ERRCODE='23514';
    END IF;
  END IF;
  IF sealed AND (TG_OP='INSERT' OR
      NEW.encrypted_content IS DISTINCT FROM OLD.encrypted_content) THEN
    NEW.encryption_checked_at:=clock_timestamp();
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.guard_live_page_comment_mutation()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  v_page_id uuid := CASE WHEN TG_OP = 'DELETE' THEN OLD.page_id ELSE NEW.page_id END;
  v_live boolean;
BEGIN
  IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN RETURN OLD; END IF;
  IF TG_OP = 'UPDATE' AND current_setting('minddy.encryption_maintenance', true) = 'on' THEN RETURN NEW; END IF;
  -- Account deletion: the ON DELETE SET NULL cascade only clears who wrote
  -- or resolved the comment, and must not depend on the page being live.
  IF TG_OP = 'UPDATE' AND pg_trigger_depth() > 1
     AND public.only_clears_columns(to_jsonb(OLD), to_jsonb(NEW),
       ARRAY['author_id', 'resolved_by', 'api_key_id'],
       ARRAY['updated_at', 'encryption_checked_at']) THEN
    RETURN NEW;
  END IF;
  SELECT deleted_at IS NULL INTO v_live FROM public.pages WHERE id = v_page_id FOR UPDATE;
  IF v_live IS DISTINCT FROM true THEN RAISE EXCEPTION 'page_not_live' USING ERRCODE = 'P0001'; END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;
