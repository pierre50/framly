-- Migration: Add target_duration_seconds to videos table
-- Description: Stores the requested total duration for generated short-form videos.

ALTER TABLE IF EXISTS public.videos
ADD COLUMN IF NOT EXISTS "target_duration_seconds" INTEGER;

COMMENT ON COLUMN public.videos.target_duration_seconds IS 'Requested total duration in seconds for the generated video (for example 15, 30, 45, 60).';
