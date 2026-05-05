-- Add generating_storyboard and decomposing to projects status constraint
ALTER TABLE public.projects
  DROP CONSTRAINT IF EXISTS projects_status_check;

ALTER TABLE public.projects
  ADD CONSTRAINT projects_status_check
  CHECK (status = ANY (ARRAY[
    'setup_draft'::text,
    'generating_storyboard'::text,
    'storyboard_ready'::text,
    'decomposing'::text,
    'pending'::text,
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

-- Add generate_storyboard to project_jobs type constraint
ALTER TABLE public.project_jobs
  DROP CONSTRAINT IF EXISTS project_jobs_type_check;

ALTER TABLE public.project_jobs
  ADD CONSTRAINT project_jobs_type_check
  CHECK (type = ANY (ARRAY[
    'decompose'::text,
    'generate_storyboard'::text,
    'generate_image'::text,
    'generate_tts'::text,
    'animate'::text,
    'assemble'::text
  ]));

-- Add storyboard and decompose to project_jobs phase constraint
ALTER TABLE public.project_jobs
  DROP CONSTRAINT IF EXISTS project_jobs_phase_check;

ALTER TABLE public.project_jobs
  ADD CONSTRAINT project_jobs_phase_check
  CHECK (phase IS NULL OR (phase = ANY (ARRAY[
    'audio'::text,
    'images'::text,
    'videos'::text,
    'assemble'::text,
    'storyboard'::text,
    'decompose'::text
  ])));
