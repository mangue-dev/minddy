-- MIN-1106: two small leaks across accounts.
--
-- 1. `storage_quota_ok` and `project_storage_quota_ok` stay callable by
--    `authenticated`, since the Storage policies call them. They answered for
--    any account or project, which told a caller whether someone else's
--    storage was full. They now answer only for the caller's own account, or a
--    project the caller can access; the policies already pass exactly that.
--    The unrestricted check moves to a helper no client can call.
--
-- 2. `broadcast_views_row` sent every view of a project to the project topic,
--    personal views included, which `views_select` shows to their owner only.
--    A personal view now goes to its owner's topic; the project topic carries
--    only the views every member sees.

CREATE OR REPLACE FUNCTION public.storage_quota_ok_for(p_user uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  select p_user is not null
     and public.account_storage_bytes(p_user) < coalesce(
           (select q.bytes from public.plan_storage_quotas q
             where q.plan_id = public.effective_plan_id(p_user)),
           (select q.bytes from public.plan_storage_quotas q where q.plan_id = 'free'),
           0)
$$;

REVOKE ALL ON FUNCTION public.storage_quota_ok_for(uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.storage_quota_ok_for(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.storage_quota_ok(p_user uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  select (p_user = auth.uid() or auth.role() = 'service_role')
     and public.storage_quota_ok_for(p_user)
$$;

CREATE OR REPLACE FUNCTION public.project_storage_quota_ok(p_project uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  select (auth.role() = 'service_role' or public.can_access_project(p_project))
     and public.storage_quota_ok_for(
       (select p.owner_id from public.projects p where p.id = p_project))
$$;

CREATE OR REPLACE FUNCTION public.broadcast_views_row()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
declare
  pid uuid := coalesce(new.project_id, old.project_id);
  owner_new uuid := case when tg_op = 'DELETE' then null else new.user_id end;
  owner_old uuid := case when tg_op = 'INSERT' then null else old.user_id end;
  -- Whether the row is a view every member sees, before or after the change:
  -- members must learn that a shared view became personal, and the reverse.
  shared boolean := pid is not null and (
    (tg_op <> 'DELETE' and new.user_id is null)
    or (tg_op <> 'INSERT' and old.user_id is null));
begin
  if shared then
    perform realtime.broadcast_changes(
      'project:' || pid, tg_op, tg_op, tg_table_name, tg_table_schema, new, old);
  end if;
  if owner_new is not null then
    perform realtime.broadcast_changes(
      'user:' || owner_new, tg_op, tg_op, tg_table_name, tg_table_schema, new, old);
  end if;
  if owner_old is not null and owner_old is distinct from owner_new then
    perform realtime.broadcast_changes(
      'user:' || owner_old, tg_op, tg_op, tg_table_name, tg_table_schema, new, old);
  end if;
  return null;
exception when others then
  return null;
end;
$$;
