BEGIN;

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS planned_game_modes text[] NOT NULL DEFAULT '{}'::text[];

ALTER TABLE public.events
  ADD CONSTRAINT events_planned_game_modes_valid CHECK (
    planned_game_modes = array_remove(ARRAY[
      CASE WHEN 'duel' = ANY(planned_game_modes) THEN 'duel' END,
      CASE WHEN 'teams' = ANY(planned_game_modes) THEN 'teams' END,
      CASE WHEN 'everybody' = ANY(planned_game_modes) THEN 'everybody' END
    ]::text[], NULL::text)
  );

-- Set the plan for the selected Bonfire Night occurrence only.
UPDATE public.events
SET planned_game_modes = ARRAY['teams']::text[]
WHERE slug = 'bonfire-night-at-amis-20261202'
  AND status = 'published'
  AND cardinality(planned_game_modes) = 0;

COMMIT;
