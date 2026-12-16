-- The cross-project board becomes "My issues" (MIN-1154): it keeps the
-- personal kind='my' system view and the cycle, and no longer has views of
-- its own. The custom global views (project_id NULL), including the default
-- "All" view each account was seeded with, are removed. Project views and
-- every system view are untouched.
--
-- No constraint is added: the previous release still seeds a default global
-- view on its board's first load, and a refused insert would fail that load
-- until the new release is deployed. The new release no longer seeds or
-- creates one.
DELETE FROM public.views
WHERE project_id IS NULL
  AND kind = 'custom';
