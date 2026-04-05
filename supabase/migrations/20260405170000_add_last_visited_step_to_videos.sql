-- Migration: add last_visited_step to videos and backfill from current progress

ALTER TABLE public.videos
ADD COLUMN IF NOT EXISTS "last_visited_step" INTEGER NOT NULL DEFAULT 1
CHECK ("last_visited_step" BETWEEN 1 AND 5);

UPDATE public.videos
SET last_visited_step = CASE
  WHEN status = 'done' THEN 5
  WHEN status = 'assembling' THEN 4
  WHEN status IN ('generating_videos', 'videos_ready') THEN 3
  WHEN status = 'images_ready' THEN 3
  WHEN jsonb_array_length(COALESCE(scenes, '[]'::jsonb)) > 0
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(COALESCE(scenes, '[]'::jsonb)) AS scene
      WHERE (scene->>'imageUrl') IS NULL
        AND COALESCE(scene->>'status', '') <> 'error'
    ) THEN 3
  WHEN status IN ('generating_audio', 'audio_ready', 'generating_images') THEN 2
  WHEN EXISTS (
    SELECT 1
    FROM jsonb_array_elements(COALESCE(scenes, '[]'::jsonb)) AS scene
    WHERE COALESCE(scene->>'status', '') IN ('generating_audio', 'generating_image')
      OR (scene->>'imageUrl') IS NOT NULL
  ) THEN 2
  ELSE 1
END;

COMMENT ON COLUMN public.videos.last_visited_step IS 'Last wizard step explicitly visited by the user, clamped by the UI to the highest unlocked step.';
