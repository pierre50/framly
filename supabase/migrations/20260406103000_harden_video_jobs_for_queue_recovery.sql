ALTER TABLE public.video_jobs
  DROP CONSTRAINT IF EXISTS video_jobs_type_check;

ALTER TABLE public.video_jobs
  DROP CONSTRAINT IF EXISTS video_jobs_status_check;

ALTER TABLE public.video_jobs
  ADD COLUMN IF NOT EXISTS phase text,
  ADD COLUMN IF NOT EXISTS provider text,
  ADD COLUMN IF NOT EXISTS meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS started_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS finished_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS last_heartbeat_at timestamp with time zone;

UPDATE public.video_jobs
SET phase = CASE
  WHEN type = 'generate_tts' THEN 'audio'
  WHEN type = 'generate_image' THEN 'images'
  WHEN type = 'animate' THEN 'videos'
  WHEN type = 'assemble' THEN 'assemble'
  ELSE null
END
WHERE phase IS NULL;

ALTER TABLE public.video_jobs
  ADD CONSTRAINT video_jobs_type_check
  CHECK (type = ANY (ARRAY[
    'decompose'::text,
    'generate_image'::text,
    'generate_tts'::text,
    'animate'::text,
    'assemble'::text
  ]));

ALTER TABLE public.video_jobs
  ADD CONSTRAINT video_jobs_phase_check
  CHECK (
    phase IS NULL OR phase = ANY (ARRAY[
      'audio'::text,
      'images'::text,
      'videos'::text,
      'assemble'::text
    ])
  );

ALTER TABLE public.video_jobs
  ADD CONSTRAINT video_jobs_status_check
  CHECK (status = ANY (ARRAY[
    'pending'::text,
    'processing'::text,
    'done'::text,
    'error'::text,
    'cancelled'::text
  ]));

CREATE INDEX IF NOT EXISTS idx_video_jobs_video_status
  ON public.video_jobs(video_id, status);

CREATE INDEX IF NOT EXISTS idx_video_jobs_phase_status
  ON public.video_jobs(phase, status);

CREATE INDEX IF NOT EXISTS idx_video_jobs_bullmq_job_id
  ON public.video_jobs(bullmq_job_id);
