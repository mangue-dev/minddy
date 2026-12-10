-- MIN-1106: every attachment object is written by the server with the service
-- role, which leaves `storage.objects.owner_id` empty. The ownership check
-- that stops a member from registering (and later destroying) someone else's
-- object therefore never fired. The server now records who uploaded an object
-- in its metadata (`minddy_uploader`), and this function returns it when
-- `owner_id` is empty. The signature and grants are unchanged.
CREATE OR REPLACE FUNCTION public.attachment_object_owners(paths text[])
RETURNS TABLE(name text, owner_id text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $$
  select o.name,
         coalesce(o.owner_id::text, nullif(o.user_metadata->>'minddy_uploader', ''))
  from storage.objects o
  where o.bucket_id = 'attachments'
    and o.name = any(paths)
$$;

REVOKE ALL ON FUNCTION public.attachment_object_owners(text[])
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.attachment_object_owners(text[]) TO service_role;
