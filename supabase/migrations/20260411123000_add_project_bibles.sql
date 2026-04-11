ALTER TABLE public.projects
  ADD COLUMN cast_bible jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN continuity_bible jsonb NULL DEFAULT NULL;
