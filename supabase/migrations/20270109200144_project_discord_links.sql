-- Discord integration (MIN-948): the Discord server and channel a project
-- posts its issue activity to.
--
-- One row per project. It holds Discord's stable ids only: the server and
-- channel names are read from Discord when the settings are shown, so no
-- name and no secret is stored here. The bot token is instance
-- configuration, never per-project data.
BEGIN;

CREATE TABLE public.project_discord_links (
  project_id uuid PRIMARY KEY REFERENCES public.projects(id) ON DELETE CASCADE,
  guild_id text NOT NULL,
  -- NULL until the owner picks a channel: nothing is posted before that.
  channel_id text,
  events text[] NOT NULL DEFAULT '{issue.created,issue.status_changed}',
  -- Interface language of the owner who connected the server: a channel has
  -- no reader of its own to take the language from.
  locale text NOT NULL DEFAULT 'en',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  -- Outcome of the last post, for the settings screen. 'disconnected' means
  -- Discord refused access to the channel or server: posting stops until the
  -- owner picks a channel again.
  last_status text,
  last_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT project_discord_links_guild_id_check CHECK (guild_id ~ '^[0-9]{1,20}$'),
  CONSTRAINT project_discord_links_channel_id_check
    CHECK (channel_id IS NULL OR channel_id ~ '^[0-9]{1,20}$'),
  CONSTRAINT project_discord_links_last_status_check
    CHECK (last_status IS NULL OR last_status IN ('ok', 'failed', 'disconnected'))
);
CREATE INDEX project_discord_links_guild_idx
  ON public.project_discord_links (guild_id);

-- The server reads and writes this table with the service role, behind its
-- own owner check. No policy: API roles get nothing.
ALTER TABLE public.project_discord_links ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.project_discord_links FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.project_discord_links TO service_role;

COMMIT;
