ALTER TABLE public.projects
ADD COLUMN keep_source_audio_when_available boolean NOT NULL DEFAULT false;
