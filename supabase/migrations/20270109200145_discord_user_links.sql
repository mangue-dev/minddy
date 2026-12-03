-- Discord integration, Numo in a channel (MIN-948): which minddy account a
-- Discord user speaks for, and the Numo surface their messages open.
--
-- A link is proven on both sides: the minddy session of the person who
-- starts it, and Discord's own OAuth2 answer for the Discord account. The
-- row holds the two stable ids and nothing else: no Discord name, no token.
BEGIN;

CREATE TABLE public.discord_user_links (
  discord_user_id text PRIMARY KEY,
  -- One Discord account per minddy account: the account settings show and
  -- remove a single link.
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT discord_user_links_discord_user_id_check
    CHECK (discord_user_id ~ '^[0-9]{1,20}$')
);

-- The server reads and writes this table with the service role, behind the
-- session of the account it concerns. No policy: API roles get nothing.
ALTER TABLE public.discord_user_links ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.discord_user_links FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.discord_user_links TO service_role;

-- A Discord channel or thread joins the shared surfaces that map to an
-- actor-private Numo conversation. The previous release never writes the new
-- value, so widening the check is compatible with it.
ALTER TABLE public.numo_surface_threads
  DROP CONSTRAINT numo_surface_threads_surface_check;
ALTER TABLE public.numo_surface_threads
  ADD CONSTRAINT numo_surface_threads_surface_check CHECK (surface IN (
    'issue_comment', 'objective_comment', 'page_comment',
    'feedback_comment', 'pull_request_comment', 'discord_message'
  ));

COMMIT;
