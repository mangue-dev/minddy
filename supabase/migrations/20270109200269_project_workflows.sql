-- MIN-1284: a project has workflows, methods the code agent follows.
--
-- `project_workflows` holds what a person and the agent read of one: its name,
-- steps, instructions and expected result, as one JSON document. It is sealed
-- under the project's key once project content encryption is active, like the
-- rest of the project's content. `previous_content` is the document before the
-- last change, which that change's result card can bring back. `version` grows
-- with every change, so an agent never overwrites one it has not read.
--
-- `project_workflow_shares` is a workflow's public link: read-only, one per
-- workflow, revoked by deleting the row. The token is found by its digest and,
-- once content encryption is on, sealed like the tokens of `view_shares`.
--
-- `routine_workflows` is the method a code routine follows. A workflow of the
-- project is copied there when its owner chooses it, so a later change reaches
-- an unattended agent only once the owner accepts it. One of minddy's is named
-- by `builtin_id` and copies nothing.
--
-- Additive only: the previous release neither reads nor writes any of it.

BEGIN;

CREATE TABLE public.project_workflows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  content text,
  previous_content text,
  encrypted_content text,
  encryption_version integer NOT NULL DEFAULT 0,
  encryption_checked_at timestamptz,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  deleted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT project_workflows_content_state CHECK (
    (encryption_version = 0 AND encrypted_content IS NULL AND content IS NOT NULL)
    OR (encryption_version > 0 AND encrypted_content IS NOT NULL
      AND content IS NULL AND previous_content IS NULL)
  )
);
CREATE INDEX project_workflows_live_idx
  ON public.project_workflows (project_id, created_at) WHERE deleted_at IS NULL;
CREATE INDEX project_workflows_trash_idx
  ON public.project_workflows (project_id, deleted_at DESC) WHERE deleted_at IS NOT NULL;
CREATE INDEX project_workflows_created_by_idx ON public.project_workflows (created_by);
CREATE INDEX project_workflows_deleted_by_idx
  ON public.project_workflows (deleted_by) WHERE deleted_by IS NOT NULL;

CREATE TABLE public.project_workflow_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id uuid NOT NULL UNIQUE REFERENCES public.project_workflows(id) ON DELETE CASCADE,
  token text NOT NULL,
  token_lookup text NOT NULL UNIQUE,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX project_workflow_shares_created_by_idx ON public.project_workflow_shares (created_by);

CREATE TABLE public.routine_workflows (
  routine_id uuid PRIMARY KEY REFERENCES public.agent_routines(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  builtin_id text,
  -- Null once the workflow is deleted for good: the routine keeps its copy.
  workflow_id uuid REFERENCES public.project_workflows(id) ON DELETE SET NULL,
  workflow_version integer,
  content text,
  encrypted_content text,
  encryption_version integer NOT NULL DEFAULT 0,
  encryption_checked_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT routine_workflows_source_check CHECK (
    CASE WHEN builtin_id IS NOT NULL
      THEN workflow_id IS NULL AND workflow_version IS NULL AND content IS NULL
        AND encrypted_content IS NULL AND encryption_version = 0
      ELSE workflow_version IS NOT NULL AND (
        (encryption_version = 0 AND encrypted_content IS NULL AND content IS NOT NULL)
        OR (encryption_version > 0 AND encrypted_content IS NOT NULL AND content IS NULL))
    END
  )
);
CREATE INDEX routine_workflows_workflow_idx
  ON public.routine_workflows (workflow_id) WHERE workflow_id IS NOT NULL;
CREATE INDEX routine_workflows_project_idx ON public.routine_workflows (project_id);

CREATE TRIGGER project_workflows_set_updated_at
  BEFORE UPDATE ON public.project_workflows
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER routine_workflows_set_updated_at
  BEFORE UPDATE ON public.routine_workflows
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Server only: the API checks the caller's access to the project.
ALTER TABLE public.project_workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_workflow_shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routine_workflows ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.project_workflows, public.project_workflow_shares,
  public.routine_workflows FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.project_workflows,
  public.project_workflow_shares, public.routine_workflows TO service_role;

-- A workflow never changes project and never goes back to clear text. It is
-- written in clear only while project content encryption is inactive; the
-- shared fence waits for an activation in flight (20270109200055).
CREATE FUNCTION public.guard_project_workflow_content()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.project_id IS DISTINCT FROM OLD.project_id THEN
    RAISE EXCEPTION 'project_workflow_scope_immutable' USING ERRCODE = '23514';
  END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock_shared(
    pg_catalog.hashtextextended('project-content-activation', 591));
  IF NEW.encryption_version > 0 THEN
    IF COALESCE((NEW.encrypted_content::jsonb->>'keyVersion')::integer
        <> NEW.encryption_version, true) THEN
      RAISE EXCEPTION 'project_workflow_content_state_invalid' USING ERRCODE = '23514';
    END IF;
    NEW.encryption_checked_at := clock_timestamp();
  ELSIF NEW.content IS NOT NULL
    AND EXISTS (SELECT 1 FROM public.project_content_encryption_scope) THEN
    -- A row written before the activation may still be put in the trash.
    IF TG_OP = 'INSERT' OR NEW.content IS DISTINCT FROM OLD.content
      OR OLD.encryption_version > 0 THEN
      RAISE EXCEPTION 'project_workflow_requires_encryption' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guard_project_workflow_content() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER project_workflows_guard_content
  BEFORE INSERT OR UPDATE ON public.project_workflows
  FOR EACH ROW EXECUTE FUNCTION public.guard_project_workflow_content();
CREATE TRIGGER routine_workflows_guard_content
  BEFORE INSERT OR UPDATE ON public.routine_workflows
  FOR EACH ROW EXECUTE FUNCTION public.guard_project_workflow_content();

-- Keeps the collection current in the other tabs and for the other members.
-- Ids only: whoever may read the workflow fetches it again.
CREATE FUNCTION public.broadcast_project_workflow_row()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  pid uuid := COALESCE(NEW.project_id, OLD.project_id);
  row_ids jsonb := pg_catalog.jsonb_build_object('id', COALESCE(NEW.id, OLD.id), 'project_id', pid);
BEGIN
  PERFORM realtime.send(
    pg_catalog.jsonb_build_object(
      'operation', TG_OP, 'table', TG_TABLE_NAME, 'schema', TG_TABLE_SCHEMA,
      'record', CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE row_ids END,
      'old_record', CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE row_ids END
    ),
    TG_OP, 'project:' || pid, true
  );
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  -- Realtime is a freshness aid and must never make the write fail.
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.broadcast_project_workflow_row() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER project_workflows_broadcast
  AFTER INSERT OR UPDATE OR DELETE ON public.project_workflows
  FOR EACH ROW EXECUTE FUNCTION public.broadcast_project_workflow_row();

COMMIT;
