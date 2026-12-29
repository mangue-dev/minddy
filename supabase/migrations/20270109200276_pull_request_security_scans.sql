-- MIN-1329: minddy looks for security flaws in the diff of an open pull
-- request and shows what it flags on the pull request, only in minddy.
--
-- - `projects.pr_security_scan_enabled`: the owner's switch, on by default for
--   existing projects too.
-- - `pull_request_security_scans`: the last scan of a pull request, one row
--   each. `run_id` names the scan that may write its result: a newer commit
--   takes the row over, and the older scan then writes nothing. `revision`
--   grows with every write, so two writers never overwrite each other.
--   `content` holds the flagged files with their explanation, the findings
--   someone dismissed and those auto-fix already asked about. It names files
--   and describes flaws, so it is sealed under the system key when pull
--   request titles are.
-- - `ai_usage` accepts the feature `pr_security`, the scan's own line in usage.
--
-- Additive only: the previous release neither reads nor writes any of it.

BEGIN;

ALTER TABLE public.projects
  ADD COLUMN pr_security_scan_enabled boolean NOT NULL DEFAULT true;

CREATE TABLE public.pull_request_security_scans (
  pull_request_id uuid PRIMARY KEY REFERENCES public.pull_requests(id) ON DELETE CASCADE,
  run_id uuid NOT NULL,
  revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
  head_sha text NOT NULL,
  state text NOT NULL CHECK (state IN ('running', 'done', 'skipped', 'failed')),
  -- Why a skipped scan read nothing.
  skip_reason text CHECK (skip_reason IN ('no_code', 'hidden', 'no_ai', 'limited')),
  -- The project the scan ran for, and the account whose AI it used.
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  payer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  scanned_files integer NOT NULL DEFAULT 0 CHECK (scanned_files >= 0),
  missed_files integer NOT NULL DEFAULT 0 CHECK (missed_files >= 0),
  content jsonb,
  encrypted_content text,
  encryption_version integer NOT NULL DEFAULT 0,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  CONSTRAINT pull_request_security_scans_skip_state CHECK ((state = 'skipped') = (skip_reason IS NOT NULL)),
  CONSTRAINT pull_request_security_scans_content_state CHECK (
    (encryption_version = 0 AND encrypted_content IS NULL)
    OR (encryption_version > 0 AND encrypted_content IS NOT NULL AND content IS NULL)
  )
);
CREATE INDEX pull_request_security_scans_project_idx
  ON public.pull_request_security_scans (project_id) WHERE project_id IS NOT NULL;
CREATE INDEX pull_request_security_scans_payer_idx
  ON public.pull_request_security_scans (payer_id) WHERE payer_id IS NOT NULL;

-- Server only: the API checks the caller's access to the pull request.
ALTER TABLE public.pull_request_security_scans ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.pull_request_security_scans FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.pull_request_security_scans TO service_role;

ALTER TABLE public.ai_usage DROP CONSTRAINT IF EXISTS ai_usage_feature_check;
ALTER TABLE public.ai_usage
  ADD CONSTRAINT ai_usage_feature_check CHECK ((feature = ANY (ARRAY['numo_chat'::text, 'numo_comment'::text, 'dictation'::text, 'transcription'::text, 'smart_assign'::text, 'smart_fill'::text, 'feedback_classify'::text, 'feedback_analyze'::text, 'embedding'::text, 'agent_code'::text, 'sandbox_compute'::text, 'web_search'::text, 'pr_review'::text, 'import_map'::text, 'landing_demo'::text, 'brief_split'::text, 'feedback_voice'::text, 'routine_code'::text, 'routine_compute'::text, 'jev_decision'::text, 'smart_triage'::text, 'jev_shadow'::text, 'faq_ask'::text, 'issue_embedding'::text, 'issue_relation'::text, 'issue_search'::text, 'numo_wake'::text, 'numo_home_brief'::text, 'merge_message'::text, 'ai_routing'::text, 'code_title'::text, 'pr_security'::text])));

COMMIT;
