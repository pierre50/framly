ALTER TABLE public.projects
ADD COLUMN youtube_description text;

COMMENT ON COLUMN public.projects.youtube_description IS
  'AI-generated YouTube description shown in the final copy/paste block.';
