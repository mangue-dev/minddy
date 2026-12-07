-- A share link says itself whether it sits on the collaboration board
-- (MIN-1060).
--
-- The board used to hold two family switches and two lists of ids
-- (`feedback_boards.show_views`, `visible_view_ids`, `show_pages`,
-- `visible_page_ids`), kept apart from the links they pointed at. The link
-- becomes the single source of truth: `view_shares.on_board`.
--
-- Compatible with the previous release: the column has a default, and the
-- board columns stay in place for the code that still reads them. They are
-- dropped once no deployed code does.

BEGIN;

ALTER TABLE public.view_shares
  ADD COLUMN on_board boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.view_shares.on_board IS
  'The link has a tab on its project''s collaboration board (MIN-1060). Without it the link is reachable by its URL only.';

-- Carry over what each board showed: the links open to anyone of the views
-- and pages ticked in its settings, family switch on. A protected link was
-- never shown as a tab, so none is placed on a board here.
UPDATE public.view_shares AS share
SET on_board = true
FROM public.views AS view, public.feedback_boards AS board
WHERE share.view_id = view.id
  AND board.project_id = view.project_id
  AND board.show_views
  AND view.id = ANY (board.visible_view_ids)
  AND share.level = 'public';

UPDATE public.view_shares AS share
SET on_board = true
FROM public.pages AS page, public.feedback_boards AS board
WHERE share.page_id = page.id
  AND board.project_id = page.project_id
  AND board.show_pages
  AND page.id = ANY (board.visible_page_ids)
  AND share.level = 'public';

CREATE INDEX view_shares_on_board_idx ON public.view_shares (on_board) WHERE on_board;

COMMIT;
