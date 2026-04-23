ALTER TABLE public.projects
  DROP CONSTRAINT IF EXISTS projects_scene_count_check;

ALTER TABLE public.projects
  ADD CONSTRAINT projects_scene_count_check
  CHECK (scene_count >= 0 AND scene_count <= 10);
