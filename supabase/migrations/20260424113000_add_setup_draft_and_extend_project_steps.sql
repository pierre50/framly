ALTER TABLE public.projects
  DROP CONSTRAINT IF EXISTS projects_status_check;

ALTER TABLE public.projects
  ADD CONSTRAINT projects_status_check
  CHECK (status = ANY (ARRAY[
    'setup_draft'::text,
    'pending'::text,
    'storyboard_ready'::text,
    'generating_audio'::text,
    'audio_ready'::text,
    'generating_images'::text,
    'images_ready'::text,
    'generating_videos'::text,
    'videos_ready'::text,
    'assembling'::text,
    'done'::text,
    'error'::text
  ]));

ALTER TABLE public.projects
  DROP CONSTRAINT IF EXISTS projects_last_visited_step_check;

ALTER TABLE public.projects
  ADD CONSTRAINT projects_last_visited_step_check
  CHECK (last_visited_step >= 1 AND last_visited_step <= 6);
