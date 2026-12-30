-- When the inbox was last opened on each signed-in device (MIN-1424). The
-- latest of an account tells its other devices which notifications to clear
-- from the system's notification center.
--
-- Additive only: the previous release neither reads nor writes it.

ALTER TABLE public.notification_devices ADD COLUMN inbox_seen_at timestamptz;
