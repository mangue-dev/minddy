-- The attachment library (MIN-1044) is a destination a tab can hold. A tab
-- stored in clear must match this list of routes, so `/library` joins it;
-- nothing else of the constraint changes.

BEGIN;

ALTER TABLE public.app_tabs
  DROP CONSTRAINT app_tabs_href_shape,
  ADD CONSTRAINT app_tabs_href_shape CHECK (
    public.app_tab_content_version(href)>0 OR (
      length(href) BETWEEN 1 AND 2000 AND
      href ~ '^/(home|all|inbox|numo|agents|routines|pull-requests|statistics|library|trash|settings|billing|admin|projects/[a-zA-Z0-9_-]+(/(feedback|objectives|settings|triage|pages(/[a-zA-Z0-9_-]+)?))?)([?#].*)?$' AND
      href !~ '[[:space:][:cntrl:]\\]'));

COMMIT;
