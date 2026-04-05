ALTER TABLE public.videos
ADD COLUMN is_favorite boolean NOT NULL DEFAULT false;

CREATE INDEX idx_videos_user_id_is_favorite
ON public.videos(user_id, is_favorite, created_at DESC);
