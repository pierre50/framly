ALTER TABLE public.projects
ADD COLUMN social_hashtags text[] NOT NULL DEFAULT ARRAY[]::text[];

ALTER TABLE public.projects
ADD CONSTRAINT projects_social_hashtags_valid CHECK (
  array_length(social_hashtags, 1) IS NULL
  OR array_length(social_hashtags, 1) <= 12
);

COMMENT ON COLUMN public.projects.social_hashtags IS
  'AI-suggested social hashtags for the final video copy/paste block.';
