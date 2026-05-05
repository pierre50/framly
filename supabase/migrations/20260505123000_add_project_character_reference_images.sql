CREATE TABLE public.project_character_reference_images (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  character_id text NOT NULL,
  file_name text NOT NULL,
  storage_path text NOT NULL UNIQUE,
  mime_type text NOT NULL,
  size_bytes integer NOT NULL CHECK (size_bytes > 0),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT project_character_reference_images_pkey PRIMARY KEY (id)
);

CREATE INDEX idx_project_character_reference_images_project_character_created_at
  ON public.project_character_reference_images(project_id, character_id, created_at ASC);

ALTER TABLE public.project_character_reference_images ENABLE ROW LEVEL SECURITY;

CREATE POLICY "project_character_reference_images_select_own" ON public.project_character_reference_images
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "project_character_reference_images_insert_own" ON public.project_character_reference_images
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "project_character_reference_images_update_own" ON public.project_character_reference_images
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "project_character_reference_images_delete_own" ON public.project_character_reference_images
  FOR DELETE USING (auth.uid() = user_id);

INSERT INTO storage.buckets (id, name, public)
VALUES ('project-character-references', 'project-character-references', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "project_character_reference_storage_insert_service" ON storage.objects
  FOR INSERT TO service_role
  WITH CHECK (bucket_id = 'project-character-references');

CREATE POLICY "project_character_reference_storage_update_service" ON storage.objects
  FOR UPDATE TO service_role
  USING (bucket_id = 'project-character-references');

CREATE POLICY "project_character_reference_storage_delete_service" ON storage.objects
  FOR DELETE TO service_role
  USING (bucket_id = 'project-character-references');

COMMENT ON TABLE public.project_character_reference_images IS 'Private project-scoped reference photos attached to detected recurring characters.';
