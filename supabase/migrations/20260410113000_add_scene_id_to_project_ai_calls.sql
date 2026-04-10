ALTER TABLE public.project_ai_calls
  ADD COLUMN IF NOT EXISTS scene_id uuid;

CREATE INDEX IF NOT EXISTS idx_project_ai_calls_project_scene_created_at
  ON public.project_ai_calls(project_id, scene_id, created_at DESC);
