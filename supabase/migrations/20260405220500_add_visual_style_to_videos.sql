ALTER TABLE IF EXISTS public.videos
ADD COLUMN IF NOT EXISTS visual_style text NOT NULL DEFAULT 'readable'
CHECK (visual_style IN ('readable', 'cinematic', 'dream', 'surreal'));

COMMENT ON COLUMN public.videos.visual_style IS 'Visual treatment preset for prompts and rendering (readable, cinematic, dream, surreal).';
