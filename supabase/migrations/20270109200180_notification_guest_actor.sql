-- MIN-1065: a notification names the share guest who caused it.
--
-- A guest's comment notifies the page's author and the members of its thread.
-- The guest has no account, so `actor_id` stays null and the inbox said
-- "Someone". The guest is recorded beside it, like on the comment itself, and
-- the inbox reads their name from `share_guests`.
--
-- Additive and nullable: the previous release neither reads nor writes it.

ALTER TABLE public.notifications
  ADD COLUMN guest_id uuid REFERENCES public.share_guests(id) ON DELETE SET NULL;

ALTER TABLE public.notifications
  ADD CONSTRAINT notifications_single_actor
    CHECK (actor_id IS NULL OR guest_id IS NULL) NOT VALID;

-- Removing a guest's row clears the notifications that name them.
CREATE INDEX notifications_guest_idx ON public.notifications (guest_id)
  WHERE guest_id IS NOT NULL;
