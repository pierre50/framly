-- Framly clean schema
-- Canonical naming:
-- - public.projects: main workspace object
-- - public.videos: assembled final render history
-- - *_project_id: foreign keys pointing to the workspace object

CREATE TABLE public.profiles (
  id uuid NOT NULL,
  first_name text,
  last_name text,
  phone text,
  role text NOT NULL DEFAULT 'user'::text
    CHECK (role = ANY (ARRAY['admin'::text, 'user'::text, 'guest'::text])),
  avatar_url text,
  updated_at timestamp with time zone DEFAULT now(),
  stripe_customer_id text UNIQUE,
  credits integer NOT NULL DEFAULT 5,
  preferred_language text NOT NULL DEFAULT 'fr'::text
    CHECK (preferred_language = ANY (ARRAY['fr'::text, 'en'::text])),
  plan_type text NOT NULL DEFAULT 'free'::text
    CHECK (plan_type = ANY (ARRAY['free'::text, 'pro'::text])),
  subscription_status text,
  CONSTRAINT profiles_pkey PRIMARY KEY (id),
  CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id)
);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id)
  VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

CREATE TABLE public.projects (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id),
  status text NOT NULL DEFAULT 'pending'::text
    CHECK (status = ANY (ARRAY[
      'pending'::text,
      'processing'::text,
      'generating_audio'::text,
      'audio_ready'::text,
      'generating_images'::text,
      'images_ready'::text,
      'generating_videos'::text,
      'videos_ready'::text,
      'assembling'::text,
      'done'::text,
      'error'::text
    ])),
  template text NOT NULL
    CHECK (template = ANY (ARRAY[
      'educatif'::text,
      'cinema'::text,
      'anime'::text
    ])),
  prompt text NOT NULL,
  scenes jsonb NOT NULL DEFAULT '[]'::jsonb,
  final_video_url text,
  credit_cost integer NOT NULL DEFAULT 5,
  error_message text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  character text NOT NULL DEFAULT 'none'::text,
  language text NOT NULL DEFAULT 'fr'::text
    CHECK (language = ANY (ARRAY['fr'::text, 'en'::text])),
  scene_count integer NOT NULL DEFAULT 0
    CHECK (scene_count >= 0 AND scene_count <= 7),
  tone text NOT NULL DEFAULT 'humor'::text
    CHECK (tone = ANY (ARRAY['humor'::text, 'serious'::text, 'dramatic'::text])),
  target_duration_seconds integer
    CHECK (
      target_duration_seconds IS NULL OR
      target_duration_seconds = ANY (ARRAY[15, 30, 45, 60])
    ),
  last_visited_step integer NOT NULL DEFAULT 1
    CHECK (last_visited_step >= 1 AND last_visited_step <= 5),
  subtitle_enabled boolean NOT NULL DEFAULT false,
  low_quality boolean NOT NULL DEFAULT true,
  visual_style text NOT NULL DEFAULT 'none'::text
    CHECK (visual_style = ANY (ARRAY[
      'none'::text,
      'historical'::text,
      'science'::text,
      'documentary'::text,
      'construction'::text,
      'before_after'::text,
      'restoration'::text,
      'makeover'::text,
      'what_if'::text,
      'mashup'::text,
      'absurd'::text,
      'body'::text,
      'mental'::text,
      'pov'::text,
      'dreamcore'::text,
      'liminal'::text,
      'weirdcore'::text,
      'analog_horror'::text,
      'archive_vhs'::text,
      'ps2'::text,
      'disposable_film'::text,
      'editorial'::text,
      'readable'::text,
      'cinematic'::text,
      'dream'::text,
      'surreal'::text
    ])),
  audio_mode text NOT NULL DEFAULT 'narration'::text
    CHECK (audio_mode = ANY (ARRAY['narration'::text, 'none'::text])),
  ambience_track_id text
    CHECK (
      ambience_track_id IS NULL OR
      ambience_track_id = ANY (ARRAY[
        'limanal-voicemod'::text,
        'bleach-slowed'::text,
        'swimming-flawed-mangoes'::text,
        'where-is-my-mind-slowed'::text,
        'idea-22'::text,
        'dramamine-flawed-mangoes'::text,
        'dont-stop-slowed'::text,
        'backrooms-lovely-bastards'::text,
        'warm-nights-xori'::text,
        'temporex-numbers'::text,
        'burning-memory'::text,
        'aquatic-ambience'::text,
        '7-weeks-3-days'::text
      ])
    ),
  is_favorite boolean NOT NULL DEFAULT false,
  has_draft_changes boolean NOT NULL DEFAULT false,
  dirty_from_step integer
    CHECK (dirty_from_step IS NULL OR (dirty_from_step >= 1 AND dirty_from_step <= 4)),
  title text,
  CONSTRAINT projects_pkey PRIMARY KEY (id)
);

CREATE TABLE public.videos (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  video_url text NOT NULL,
  version_number integer NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT videos_pkey PRIMARY KEY (id),
  CONSTRAINT videos_project_id_version_number_key UNIQUE (project_id, version_number)
);

CREATE TABLE public.project_jobs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  type text NOT NULL
    CHECK (type = ANY (ARRAY[
      'decompose'::text,
      'generate_image'::text,
      'generate_tts'::text,
      'animate'::text,
      'assemble'::text
    ])),
  status text NOT NULL DEFAULT 'pending'::text
    CHECK (status = ANY (ARRAY[
      'pending'::text,
      'processing'::text,
      'done'::text,
      'error'::text,
      'cancelled'::text
    ])),
  scene_index integer,
  fal_job_id text,
  asset_url text,
  bullmq_job_id text,
  progress integer NOT NULL DEFAULT 0,
  error text,
  result jsonb,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  processed_at timestamp with time zone,
  phase text
    CHECK (phase IS NULL OR (phase = ANY (ARRAY[
      'audio'::text,
      'images'::text,
      'videos'::text,
      'assemble'::text
    ]))),
  provider text,
  meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  started_at timestamp with time zone,
  finished_at timestamp with time zone,
  last_heartbeat_at timestamp with time zone,
  CONSTRAINT project_jobs_pkey PRIMARY KEY (id)
);

CREATE TABLE public.credit_transactions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id),
  amount integer NOT NULL,
  reason text NOT NULL
    CHECK (reason = ANY (ARRAY[
      'signup_bonus'::text,
      'video_generated'::text,
      'stripe_purchase'::text,
      'admin_adjustment'::text
    ])),
  stripe_payment_intent_id text,
  project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT credit_transactions_pkey PRIMARY KEY (id)
);

CREATE INDEX idx_projects_user_id ON public.projects(user_id);
CREATE INDEX idx_projects_status ON public.projects(status);
CREATE INDEX idx_projects_user_favorite_created_at
  ON public.projects(user_id, is_favorite, created_at DESC);

CREATE INDEX idx_videos_project_id
  ON public.videos(project_id, created_at DESC);

CREATE INDEX idx_project_jobs_project_id ON public.project_jobs(project_id);
CREATE INDEX idx_project_jobs_fal_job_id ON public.project_jobs(fal_job_id);
CREATE INDEX idx_project_jobs_status ON public.project_jobs(status);
CREATE INDEX idx_project_jobs_project_status ON public.project_jobs(project_id, status);
CREATE INDEX idx_project_jobs_phase_status ON public.project_jobs(phase, status);
CREATE INDEX idx_project_jobs_bullmq_job_id ON public.project_jobs(bullmq_job_id);

CREATE INDEX idx_credit_transactions_user_id ON public.credit_transactions(user_id);
CREATE UNIQUE INDEX idx_credit_transactions_stripe_payment_intent_unique
  ON public.credit_transactions (stripe_payment_intent_id)
  WHERE stripe_payment_intent_id IS NOT NULL;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "projects_select_own" ON public.projects
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "projects_insert_own" ON public.projects
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "projects_update_own" ON public.projects
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "projects_delete_own" ON public.projects
  FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "videos_select_own" ON public.videos
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = videos.project_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "project_jobs_select_own" ON public.project_jobs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_jobs.project_id
        AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "credit_transactions_select_own" ON public.credit_transactions
  FOR SELECT USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.consume_credit(
  p_user_id uuid,
  p_video_id uuid
)
RETURNS void AS $$
BEGIN
  IF (SELECT credits FROM public.profiles WHERE id = p_user_id) < 1 THEN
    RAISE EXCEPTION 'insufficient_credits';
  END IF;

  UPDATE public.profiles
  SET credits = credits - 1,
      updated_at = now()
  WHERE id = p_user_id;

  INSERT INTO public.credit_transactions (user_id, amount, reason, project_id)
  VALUES (p_user_id, -1, 'video_generated', p_video_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.grant_purchased_credits(
  p_user_id uuid,
  p_credits_amount integer,
  p_stripe_payment_intent_id text
)
RETURNS boolean AS $$
DECLARE
  inserted_count integer;
BEGIN
  UPDATE public.profiles
  SET credits = credits + p_credits_amount,
      updated_at = now()
  WHERE id = p_user_id;

  INSERT INTO public.credit_transactions (
    user_id,
    amount,
    reason,
    stripe_payment_intent_id
  )
  VALUES (
    p_user_id,
    p_credits_amount,
    'stripe_purchase',
    p_stripe_payment_intent_id
  )
  ON CONFLICT (stripe_payment_intent_id)
    WHERE stripe_payment_intent_id IS NOT NULL
  DO NOTHING;

  GET DIAGNOSTICS inserted_count = ROW_COUNT;

  IF inserted_count = 0 THEN
    UPDATE public.profiles
    SET credits = credits - p_credits_amount,
        updated_at = now()
    WHERE id = p_user_id;

    RETURN false;
  END IF;

  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

REVOKE ALL ON FUNCTION public.grant_purchased_credits(uuid, integer, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.grant_purchased_credits(uuid, integer, text) FROM anon;
REVOKE ALL ON FUNCTION public.grant_purchased_credits(uuid, integer, text) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.grant_purchased_credits(uuid, integer, text) TO service_role;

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

COMMENT ON TABLE public.projects IS 'Project workspace containing the prompt, scenes, generation state, and the latest final render pointer.';
COMMENT ON TABLE public.videos IS 'Versioned final videos assembled from a project.';
COMMENT ON COLUMN public.projects.title IS 'Short user-editable name for the project.';
COMMENT ON COLUMN public.projects.has_draft_changes IS 'True when upstream edits were saved but not fully reapplied to the current final output.';
COMMENT ON COLUMN public.projects.dirty_from_step IS 'Earliest wizard step impacted by the current draft changes.';
COMMENT ON COLUMN public.videos.project_id IS 'Project owning this final assembled video version.';
