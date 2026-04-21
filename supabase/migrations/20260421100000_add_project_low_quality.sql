ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS low_quality boolean NOT NULL DEFAULT true;
