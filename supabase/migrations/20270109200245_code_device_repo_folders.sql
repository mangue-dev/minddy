-- MIN-1212: the name of each project's repository folder on a computer.
--
-- A computer reports which projects have their repository folder linked on
-- it (`repo_projects`). Its owner now also sees each folder's name from
-- another device, in the composer's computer and project menu: the folder's
-- last segment, never its path. The names are sent with the heartbeat as a
-- JSON object from project id to folder name, sealed under the owner's user
-- key like the computer's own name.
--
-- Additive only: the previous release neither reads nor writes the column.

BEGIN;

ALTER TABLE public.code_devices
  ADD COLUMN repo_folders text CHECK (char_length(repo_folders) <= 200000);

COMMIT;
