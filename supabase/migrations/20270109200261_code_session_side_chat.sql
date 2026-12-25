-- MIN-1279: a side chat, a code agent conversation opened beside another one.
--
-- `side_chat_of` is its main conversation: its CLI session starts as a copy of
-- that one's, and it works in the same folder. The API creates it with the
-- owner, project, issue, pull request and machine of the main conversation, so
-- `code_sessions_select` gives both the same readers.
--
-- No foreign key: the machine finds the folder a side chat works in by that
-- conversation's id, which must not change under it. Deleting the main
-- conversation archives its side chats in the API.
--
-- Additive only: the previous release neither reads nor writes the column, and
-- lists a side chat as any other conversation.

BEGIN;

ALTER TABLE public.code_sessions
  ADD COLUMN side_chat_of uuid,
  ADD CONSTRAINT code_sessions_side_chat_check CHECK (side_chat_of <> id);

COMMIT;
