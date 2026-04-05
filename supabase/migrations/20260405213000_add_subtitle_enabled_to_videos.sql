ALTER TABLE IF EXISTS public.videos
ADD COLUMN IF NOT EXISTS subtitle_enabled boolean NOT NULL DEFAULT false;
