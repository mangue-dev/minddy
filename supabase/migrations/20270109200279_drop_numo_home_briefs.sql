-- MIN-1356: drop what is left of Numo's word on the home page.
--
-- MIN-1354 removed the word from the application: nothing on `main` reads or
-- writes these objects any more. This migration removes:
--
-- * `numo_home_briefs`, with its indexes, its realtime trigger and the
--   function behind it;
-- * the `home_brief_model` routes of `user_ai_usage_routes`, and that value in
--   the table's CHECK list (last defined by 20270109200113);
-- * `claim_numo_urgent_note`, replaced by `claim_numo_note` (20270109200264);
-- * `numo_journal_entries.seen_at` and its index, which only the word used.
--
-- Kept: the `numo_home_brief` value of `ai_usage`, so past usage stays
-- readable in the history.
--
-- Destructive: the summaries still stored are deleted with the table.
-- Conversations that start with one keep it, as a message of their own.
--
-- Not compatible with 0.60.2, which still uses these objects: until the
-- application is switched to the release that carries this migration, its home
-- summary, account export, journal reads and urgent notes fail. The maintainer
-- accepted that window rather than waiting one more release.

BEGIN;

DROP TABLE public.numo_home_briefs;
DROP FUNCTION public.broadcast_numo_home_brief_row();

DELETE FROM public.user_ai_usage_routes WHERE usage_key = 'home_brief_model';

ALTER TABLE public.user_ai_usage_routes
  DROP CONSTRAINT user_ai_usage_routes_usage_key_check;

ALTER TABLE public.user_ai_usage_routes
  ADD CONSTRAINT user_ai_usage_routes_usage_key_check CHECK (usage_key IN (
    'assistant_model', 'conversation_title_model', 'web_search_model', 'numo_wake_model',
    'smart_assign_model', 'smart_fill_model', 'smart_fill_title_model',
    'import_map_model', 'brief_model', 'issue_embedding_model',
    'issue_relation_model', 'dictate_model', 'transcription_model',
    'feedback_analysis_model', 'feedback_embedding_model'
  ));

DROP FUNCTION public.claim_numo_urgent_note(uuid, uuid, integer);

DROP INDEX public.idx_numo_journal_entries_unseen;
ALTER TABLE public.numo_journal_entries DROP COLUMN seen_at;

COMMIT;
