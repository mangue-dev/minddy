-- The order of a project's favorite pages, apart from the page tree.
--
-- A favorite used to be listed where the tree put it, so a page dropped
-- between two favorites was pinned but did not land where it was dropped.
-- `favorite_position` is a fractional key (same alphabet as `position`) that
-- the sidebar sorts favorite roots by; a favorite without one (pinned from a
-- menu, by an agent or by an older client) follows them in tree order. Like
-- `favorite`, it is shared by the project and carries no author.
ALTER TABLE public.pages ADD COLUMN IF NOT EXISTS favorite_position text;

-- Reordering the favorites must reach the other members' sidebars: the
-- broadcast trigger of `20270109200054_page_collaboration` gains the column.
DROP TRIGGER IF EXISTS pages_broadcast_update ON public.pages;
CREATE TRIGGER pages_broadcast_update AFTER UPDATE ON public.pages
  FOR EACH ROW WHEN (OLD.encrypted_content IS DISTINCT FROM NEW.encrypted_content OR
    OLD.title IS DISTINCT FROM NEW.title OR
    OLD.icon IS DISTINCT FROM NEW.icon OR
    OLD.parent_id IS DISTINCT FROM NEW.parent_id OR
    OLD.position IS DISTINCT FROM NEW.position OR
    OLD.favorite IS DISTINCT FROM NEW.favorite OR
    OLD.favorite_position IS DISTINCT FROM NEW.favorite_position OR
    OLD.deleted_at IS DISTINCT FROM NEW.deleted_at OR
    OLD.deleted_root_id IS DISTINCT FROM NEW.deleted_root_id OR
    OLD.parent_block_removed IS DISTINCT FROM NEW.parent_block_removed OR
    OLD.content IS DISTINCT FROM NEW.content OR
    OLD.database_schema IS DISTINCT FROM NEW.database_schema OR
    OLD.database_title_name IS DISTINCT FROM NEW.database_title_name OR
    OLD.property_values IS DISTINCT FROM NEW.property_values OR
    OLD.body_revision IS DISTINCT FROM NEW.body_revision OR
    OLD.title_revision IS DISTINCT FROM NEW.title_revision)
  EXECUTE FUNCTION public.broadcast_page_row();
