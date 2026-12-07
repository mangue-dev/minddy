-- The owner orders the tabs of the collaboration board (MIN-1060).
--
-- `tab_order` lists tab keys in display order: 'feedback' for the feedback
-- tab, a `view_shares.id` for a link placed on the board. It only orders:
-- which links are on the board stays `view_shares.on_board`. A tab the list
-- does not name comes after the named ones, in the default order.
--
-- Compatible with the previous release: the column defaults to an empty
-- list, which is the order served until now.

BEGIN;

ALTER TABLE public.feedback_boards
  ADD COLUMN tab_order jsonb NOT NULL DEFAULT '[]'::jsonb;

COMMENT ON COLUMN public.feedback_boards.tab_order IS
  'Display order of the collaboration board tabs (MIN-1060): ''feedback'' or a view_shares.id. Orders only; view_shares.on_board decides which links are tabs.';

COMMIT;
