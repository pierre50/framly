ALTER TABLE public.projects
  DROP CONSTRAINT IF EXISTS projects_status_check;

ALTER TABLE public.projects
  ADD CONSTRAINT projects_status_check
  CHECK (status = ANY (ARRAY[
    'pending'::text,
    'storyboard_ready'::text,
    'processing'::text,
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
  ADD COLUMN storyboard_scenes jsonb NOT NULL DEFAULT '[]'::jsonb;
