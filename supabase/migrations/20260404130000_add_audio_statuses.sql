-- Add generating_audio and audio_ready statuses to the videos status CHECK constraint

ALTER TABLE public.videos
  DROP CONSTRAINT IF EXISTS videos_status_check;

ALTER TABLE public.videos
  ADD CONSTRAINT videos_status_check
  CHECK (status = ANY (ARRAY[
    'pending'::text,
    'processing'::text,
    'generating_images'::text,
    'images_ready'::text,
    'generating_videos'::text,
    'videos_ready'::text,
    'generating_audio'::text,
    'audio_ready'::text,
    'assembling'::text,
    'done'::text,
    'error'::text
  ]));
