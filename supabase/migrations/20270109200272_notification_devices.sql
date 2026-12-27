-- One device per notification (MIN-1341): the server picks where a person most
-- likely is instead of ringing every device they own.
--
-- `notification_devices` holds one row per signed-in session: what kind of
-- device it is, when the person last used it, and whether it shows its own
-- banners while it is open. It leaves with its session. Written by the app's
-- own route, read by the sender; no client reads it.
--
-- `notifications.banner_device_id` names the desktop app that shows this one
-- itself. Null when the server pushes it, or when no device can show it. No
-- foreign key: it is only read in the seconds after the insert.
--
-- Additive only: the previous release neither reads nor writes either.

BEGIN;

CREATE TABLE public.notification_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL UNIQUE REFERENCES auth.sessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CONSTRAINT notification_devices_kind_check CHECK (kind IN ('desktop', 'mobile', 'web')),
  -- When the person last used the device; null once it is locked or closed.
  active_at timestamptz,
  -- When it last reported: a desktop app that stopped is not open any more.
  seen_at timestamptz NOT NULL DEFAULT now(),
  shows_inbox boolean NOT NULL DEFAULT false,
  shows_agents boolean NOT NULL DEFAULT false
);
CREATE INDEX notification_devices_user_idx ON public.notification_devices (user_id);

ALTER TABLE public.notification_devices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.notification_devices FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.notification_devices TO service_role;

ALTER TABLE public.notifications ADD COLUMN banner_device_id uuid;

COMMIT;
