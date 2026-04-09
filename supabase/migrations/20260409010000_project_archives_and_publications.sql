ALTER TABLE public.projects
  ADD COLUMN is_archived boolean NOT NULL DEFAULT false,
  ADD COLUMN archived_at timestamp with time zone;

CREATE INDEX idx_projects_user_archived_created_at
  ON public.projects(user_id, is_archived, created_at DESC);

CREATE TABLE public.project_publications (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  platform text NOT NULL
    CHECK (platform = ANY (ARRAY[
      'tiktok'::text,
      'youtube_short'::text,
      'youtube'::text
    ])),
  url text NOT NULL,
  external_id text,
  title text,
  published_at timestamp with time zone,
  view_count integer
    CHECK (view_count IS NULL OR view_count >= 0),
  like_count integer
    CHECK (like_count IS NULL OR like_count >= 0),
  comment_count integer
    CHECK (comment_count IS NULL OR comment_count >= 0),
  last_synced_at timestamp with time zone,
  sync_status text NOT NULL DEFAULT 'pending'::text
    CHECK (sync_status = ANY (ARRAY[
      'pending'::text,
      'synced'::text,
      'error'::text
    ])),
  sync_error text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT project_publications_pkey PRIMARY KEY (id),
  CONSTRAINT project_publications_project_platform_url_key UNIQUE (project_id, platform, url)
);

CREATE INDEX idx_project_publications_project_id_created_at
  ON public.project_publications(project_id, created_at DESC);

CREATE INDEX idx_project_publications_platform_external_id
  ON public.project_publications(platform, external_id)
  WHERE external_id IS NOT NULL;

ALTER TABLE public.project_publications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "project_publications_select_own" ON public.project_publications
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_publications.project_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "project_publications_insert_own" ON public.project_publications
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_publications.project_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "project_publications_update_own" ON public.project_publications
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_publications.project_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "project_publications_delete_own" ON public.project_publications
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_publications.project_id
        AND p.user_id = auth.uid()
    )
  );

COMMENT ON COLUMN public.projects.is_archived IS 'True when the project is hidden from active dashboards and lists.';
COMMENT ON COLUMN public.projects.archived_at IS 'Timestamp of the latest archival action.';
COMMENT ON TABLE public.project_publications IS 'Published links and optional performance metrics for a project across social platforms.';
