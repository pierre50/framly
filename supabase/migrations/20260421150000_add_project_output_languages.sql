ALTER TABLE public.projects
ADD COLUMN output_languages text[] NOT NULL DEFAULT ARRAY['fr']::text[]
CHECK (
  array_length(output_languages, 1) >= 1
  AND output_languages <@ ARRAY['fr'::text, 'en'::text]
);

UPDATE public.projects
SET output_languages = ARRAY[language]::text[]
WHERE output_languages = ARRAY['fr']::text[] AND language <> 'fr';

ALTER TABLE public.videos
ADD COLUMN language text NOT NULL DEFAULT 'fr'::text
CHECK (language = ANY (ARRAY['fr'::text, 'en'::text]));

UPDATE public.videos AS v
SET language = p.language
FROM public.projects AS p
WHERE p.id = v.project_id;

ALTER TABLE public.project_ai_calls
  DROP CONSTRAINT IF EXISTS project_ai_calls_step_check;

ALTER TABLE public.project_ai_calls
  ADD CONSTRAINT project_ai_calls_step_check
  CHECK (step = ANY (ARRAY[
    'decompose'::text,
    'translate_narration'::text,
    'generate_audio'::text,
    'generate_image'::text,
    'generate_video'::text
  ]));
