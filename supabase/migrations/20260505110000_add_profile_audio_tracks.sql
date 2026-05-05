CREATE TABLE public.profile_audio_tracks (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label text NOT NULL,
  file_name text NOT NULL,
  storage_path text NOT NULL UNIQUE,
  mime_type text NOT NULL,
  size_bytes integer NOT NULL CHECK (size_bytes > 0),
  duration_seconds numeric(10,2),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT profile_audio_tracks_pkey PRIMARY KEY (id)
);

CREATE INDEX idx_profile_audio_tracks_user_created_at
  ON public.profile_audio_tracks(user_id, created_at DESC);

ALTER TABLE public.profile_audio_tracks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profile_audio_tracks_select_own" ON public.profile_audio_tracks
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "profile_audio_tracks_insert_own" ON public.profile_audio_tracks
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "profile_audio_tracks_update_own" ON public.profile_audio_tracks
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "profile_audio_tracks_delete_own" ON public.profile_audio_tracks
  FOR DELETE USING (auth.uid() = user_id);

ALTER TABLE public.projects
  ADD COLUMN custom_ambience_track_id uuid REFERENCES public.profile_audio_tracks(id) ON DELETE SET NULL;

CREATE INDEX idx_projects_custom_ambience_track_id
  ON public.projects(custom_ambience_track_id);

INSERT INTO storage.buckets (id, name, public)
VALUES ('profile-audio', 'profile-audio', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "profile_audio_storage_insert_service" ON storage.objects
  FOR INSERT TO service_role
  WITH CHECK (bucket_id = 'profile-audio');

CREATE POLICY "profile_audio_storage_update_service" ON storage.objects
  FOR UPDATE TO service_role
  USING (bucket_id = 'profile-audio');

CREATE POLICY "profile_audio_storage_delete_service" ON storage.objects
  FOR DELETE TO service_role
  USING (bucket_id = 'profile-audio');

COMMENT ON TABLE public.profile_audio_tracks IS 'Per-user uploaded music tracks available in project setup.';
COMMENT ON COLUMN public.projects.custom_ambience_track_id IS 'Optional user-owned background track selected instead of a built-in ambience.';
