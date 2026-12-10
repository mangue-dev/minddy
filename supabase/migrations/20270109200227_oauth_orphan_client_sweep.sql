-- MIN-1106: the sweep of dynamically registered OAuth clients read 200 old
-- clients with no order, then kept those with a grant. Once 200 clients with
-- grants came first, every run read the same rows and spam registrations
-- piled up. The anti-join below picks only clients with no grant at all,
-- revoked or not, so each run reaches the next orphans, and it decides in
-- one statement, so no partial read can condemn a client in use.
create or replace function public.delete_orphan_oauth_clients(p_limit integer default 500)
returns integer
language sql
security invoker
set search_path = ''
as $$
  with doomed as (
    select c.client_id
      from public.oauth_clients c
     where c.created_at < now() - interval '7 days'
       and not exists (select 1 from public.oauth_grants g where g.client_id = c.client_id)
     order by c.created_at
     limit greatest(1, least(coalesce(p_limit, 500), 1000))
  ), deleted as (
    delete from public.oauth_clients c
     using doomed d
     where c.client_id = d.client_id
       and not exists (select 1 from public.oauth_grants g where g.client_id = c.client_id)
    returning 1
  )
  select count(*)::integer from deleted;
$$;

revoke all on function public.delete_orphan_oauth_clients(integer) from public, anon, authenticated;
grant execute on function public.delete_orphan_oauth_clients(integer) to service_role;
