ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS voice_gender text NOT NULL DEFAULT 'male';

ALTER TABLE public.projects
  DROP CONSTRAINT IF EXISTS projects_voice_gender_check;

ALTER TABLE public.projects
  ADD CONSTRAINT projects_voice_gender_check
  CHECK (voice_gender = ANY (ARRAY['female'::text, 'male'::text]));
