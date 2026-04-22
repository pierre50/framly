ALTER TABLE public.project_ai_calls
  ALTER COLUMN scene_id TYPE text USING scene_id::text;
