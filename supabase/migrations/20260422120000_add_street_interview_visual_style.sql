ALTER TABLE public.projects
DROP CONSTRAINT IF EXISTS projects_visual_style_check;

ALTER TABLE public.projects
ADD CONSTRAINT projects_visual_style_check
CHECK (visual_style = ANY (ARRAY[
  'none'::text,
  'historical'::text,
  'science'::text,
  'documentary'::text,
  'construction'::text,
  'before_after'::text,
  'restoration'::text,
  'makeover'::text,
  'what_if'::text,
  'mashup'::text,
  'absurd'::text,
  'body'::text,
  'mental'::text,
  'pov'::text,
  'dreamcore'::text,
  'liminal'::text,
  'weirdcore'::text,
  'analog_horror'::text,
  'archive_vhs'::text,
  'ps2'::text,
  'disposable_film'::text,
  'street_interview'::text,
  'editorial'::text,
  'readable'::text,
  'cinematic'::text,
  'dream'::text,
  'surreal'::text
]));
