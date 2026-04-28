ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS brief_analysis jsonb NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.projects.brief_analysis IS 'LLM-derived classification and production hints extracted from the initial user brief.';
