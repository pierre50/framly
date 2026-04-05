ALTER TABLE IF EXISTS public.videos
ADD COLUMN IF NOT EXISTS tone TEXT DEFAULT 'humor'
CHECK (tone IN ('humor', 'serious', 'dramatic'));

COMMENT ON COLUMN public.videos.tone IS 'The tone of the video (humor, serious, dramatic)';