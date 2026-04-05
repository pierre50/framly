ALTER TABLE IF EXISTS public.videos
ADD COLUMN IF NOT EXISTS audio_mode text NOT NULL DEFAULT 'narration'
CHECK (audio_mode IN ('narration', 'none'));

COMMENT ON COLUMN public.videos.audio_mode IS 'Audio behavior preset for the video pipeline (narration or none).';
