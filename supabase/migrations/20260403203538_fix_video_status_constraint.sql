-- Fix video status CHECK constraint to include all pipeline statuses
-- Fix storage bucket creation for video assembly

-- 1. Update status constraint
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
    'assembling'::text,
    'done'::text,
    'error'::text
  ]));

-- 2. Create storage bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('videos', 'videos', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "videos_storage_insert_service" ON storage.objects
  FOR INSERT TO service_role
  WITH CHECK (bucket_id = 'videos');

CREATE POLICY "videos_storage_update_service" ON storage.objects
  FOR UPDATE TO service_role
  USING (bucket_id = 'videos');

CREATE POLICY "videos_storage_select_public" ON storage.objects
  FOR SELECT USING (bucket_id = 'videos');
