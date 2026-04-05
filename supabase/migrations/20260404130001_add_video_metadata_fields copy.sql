-- Migration: Add character, language and scene_count to videos table
-- Description: Supports the new video studio features including character consistency and language selection.

ALTER TABLE IF EXISTS public.videos 
ADD COLUMN IF NOT EXISTS "character" TEXT DEFAULT 'none',
ADD COLUMN IF NOT EXISTS "language" TEXT DEFAULT 'fr',
ADD COLUMN IF NOT EXISTS "scene_count" INTEGER DEFAULT 0;

-- Ajout d'un commentaire pour la documentation automatique de Supabase
COMMENT ON COLUMN public.videos.character IS 'The ID of the central character used for AI consistency (e.g., napoleon, astronaut)';
COMMENT ON COLUMN public.videos.language IS 'The language code for narration (e.g., fr, en)';
COMMENT ON COLUMN public.videos.scene_count IS 'Total number of scenes requested for this video';
