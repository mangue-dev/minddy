-- MIN-1088: recurrences every N days, weeks, months or years.
--
-- `recurrence` keeps its unit cadence (daily, weekly, monthly, yearly) and
-- `recurrence_interval` says how many of them separate two occurrences:
-- `monthly` + 3 is every three months. Every existing row reads 1, so the
-- series already in place keep their behavior, and the previous release,
-- which does not know the column, keeps writing rows that read 1.
--
-- The column means something only while `recurrence` is set; the writers
-- reset it to 1 when they clear the cadence.

ALTER TABLE public.issues
  ADD COLUMN recurrence_interval smallint NOT NULL DEFAULT 1;

ALTER TABLE public.issues
  ADD CONSTRAINT issues_recurrence_interval_check
  CHECK (recurrence_interval BETWEEN 1 AND 99);
