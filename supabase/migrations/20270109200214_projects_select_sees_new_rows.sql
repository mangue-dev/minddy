-- MIN-910: a project can be read back by the statement that creates it.
--
-- 20270109200212 reduced projects_select to
-- `id IN (SELECT public.accessible_project_ids())`. That function is STABLE
-- and reads public.projects itself, so it sees the table as it was when the
-- statement started. `INSERT ... RETURNING` (the app's `.insert().select()`)
-- checks the new row against this policy, the function cannot see it, and
-- every project creation failed with 42501.
--
-- A direct owner test comes first again. It is evaluated once per statement
-- through `(SELECT auth.uid())` and admits the new row; the function still
-- covers memberships. The set of readable projects is unchanged: the
-- function returns the owned projects plus the member ones.

ALTER POLICY projects_select ON public.projects
  USING ((owner_id = (SELECT auth.uid())) OR (id IN (SELECT public.accessible_project_ids())));
