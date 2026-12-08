-- MIN-1097: a member who runs a personal key picks the model and reasoning
-- level of each task tier of the Auto router, as the administrator does for
-- the instance. The existing `model` and `reasoning_level` columns become
-- the standard tier's; the simple and complex tiers get their own columns,
-- filled with the member's single choice so every tier keeps running what
-- it ran before.
--
-- Additive only: the previous release reads `model` and `reasoning_level`
-- for every text call and never reads the new columns.

BEGIN;

ALTER TABLE public.user_numo_preferences
  ADD COLUMN IF NOT EXISTS light_model text
    CHECK (light_model IS NULL OR light_model ~ '^[A-Za-z0-9_./:@-]{1,200}$'),
  ADD COLUMN IF NOT EXISTS light_reasoning_level text
    CHECK (light_reasoning_level IS NULL
      OR light_reasoning_level IN ('off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max')),
  ADD COLUMN IF NOT EXISTS complex_model text
    CHECK (complex_model IS NULL OR complex_model ~ '^[A-Za-z0-9_./:@-]{1,200}$'),
  ADD COLUMN IF NOT EXISTS complex_reasoning_level text
    CHECK (complex_reasoning_level IS NULL
      OR complex_reasoning_level IN ('off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'));

UPDATE public.user_numo_preferences
SET light_model = model,
    light_reasoning_level = reasoning_level,
    complex_model = model,
    complex_reasoning_level = reasoning_level
WHERE (model IS NOT NULL OR reasoning_level IS NOT NULL)
  AND light_model IS NULL AND light_reasoning_level IS NULL
  AND complex_model IS NULL AND complex_reasoning_level IS NULL;

COMMIT;
