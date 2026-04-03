-- ============================================================
-- FRAMLY — Migration initiale
-- À coller dans le fichier généré par :
-- pnpm exec supabase migration new framly_init
-- ============================================================


-- ------------------------------------------------------------
-- 1. PROFILES
-- Réutilisé depuis Deviscope — on remplace analyses_remaining
-- par credits (default 5 offerts à l'inscription)
-- ------------------------------------------------------------

CREATE TABLE public.profiles (
  id uuid NOT NULL,
  first_name text,
  last_name text,
  phone text,
  role text DEFAULT 'user'::text CHECK (role = ANY (ARRAY['admin'::text, 'user'::text, 'guest'::text])),
  avatar_url text,
  updated_at timestamp with time zone DEFAULT now(),
  stripe_customer_id text UNIQUE,
  credits integer NOT NULL DEFAULT 5,
  CONSTRAINT profiles_pkey PRIMARY KEY (id),
  CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id)
);

-- Trigger : créer un profil automatiquement à l'inscription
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


-- ------------------------------------------------------------
-- 2. VIDEOS (ex-projects)
-- Représente une demande de génération vidéo
-- ------------------------------------------------------------

CREATE TABLE public.videos (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id),
  status text NOT NULL DEFAULT 'pending'::text
    CHECK (status = ANY (ARRAY[
      'pending'::text,
      'processing'::text,
      'generating_images'::text,
      'images_ready'::text,
      'generating_videos'::text,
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
  scenes jsonb DEFAULT '[]'::jsonb,        -- JSON décomposé par le LLM (4-5 scènes)
  final_video_url text,                    -- URL Supabase Storage après assemblage
  credit_cost integer NOT NULL DEFAULT 1,
  error_message text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT videos_pkey PRIMARY KEY (id)
);


-- ------------------------------------------------------------
-- 3. VIDEO_JOBS
-- Un job par étape du pipeline (image, tts, animation, assemble)
-- Réutilise la logique de project_jobs
-- ------------------------------------------------------------

CREATE TABLE public.video_jobs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  video_id uuid NOT NULL REFERENCES public.videos(id) ON DELETE CASCADE,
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
      'error'::text
    ])),
  scene_index integer,                    -- null pour decompose et assemble
  fal_job_id text,                        -- job_id retourné par Fal.ai (Kling / FLUX)
  asset_url text,                         -- URL de l'asset généré (image / audio / clip)
  bullmq_job_id text,                     -- job_id BullMQ pour tracking interne
  progress integer NOT NULL DEFAULT 0,
  error text,
  result jsonb,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  processed_at timestamp with time zone,
  CONSTRAINT video_jobs_pkey PRIMARY KEY (id)
);


-- ------------------------------------------------------------
-- 4. CREDIT_TRANSACTIONS
-- Historique de tous les mouvements de crédits
-- ------------------------------------------------------------

CREATE TABLE public.credit_transactions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id),
  amount integer NOT NULL,               -- positif = ajout, négatif = consommation
  reason text NOT NULL
    CHECK (reason = ANY (ARRAY[
      'signup_bonus'::text,
      'video_generated'::text,
      'stripe_purchase'::text,
      'admin_adjustment'::text
    ])),
  stripe_payment_intent_id text,         -- renseigné uniquement pour stripe_purchase
  video_id uuid REFERENCES public.videos(id),  -- renseigné pour video_generated
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT credit_transactions_pkey PRIMARY KEY (id)
);


-- ------------------------------------------------------------
-- 5. INDEXES
-- ------------------------------------------------------------

CREATE INDEX idx_videos_user_id ON public.videos(user_id);
CREATE INDEX idx_videos_status ON public.videos(status);
CREATE INDEX idx_video_jobs_video_id ON public.video_jobs(video_id);
CREATE INDEX idx_video_jobs_fal_job_id ON public.video_jobs(fal_job_id);
CREATE INDEX idx_video_jobs_status ON public.video_jobs(status);
CREATE INDEX idx_credit_transactions_user_id ON public.credit_transactions(user_id);


-- ------------------------------------------------------------
-- 6. RLS (Row Level Security)
-- ------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_transactions ENABLE ROW LEVEL SECURITY;

-- profiles : lecture et update uniquement sur son propre profil
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- videos : CRUD uniquement sur ses propres vidéos
CREATE POLICY "videos_select_own" ON public.videos
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "videos_insert_own" ON public.videos
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "videos_update_own" ON public.videos
  FOR UPDATE USING (auth.uid() = user_id);

-- video_jobs : lecture via la vidéo parente
CREATE POLICY "video_jobs_select_own" ON public.video_jobs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.videos v
      WHERE v.id = video_jobs.video_id
        AND v.user_id = auth.uid()
    )
  );

-- credit_transactions : lecture uniquement sur ses propres transactions
CREATE POLICY "credit_transactions_select_own" ON public.credit_transactions
  FOR SELECT USING (auth.uid() = user_id);


-- ------------------------------------------------------------
-- 7. FONCTION : décrémenter les crédits à la génération
-- Appelée côté backend (service role) — pas exposée en RLS
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.consume_credit(
  p_user_id uuid,
  p_video_id uuid
)
RETURNS void AS $$
BEGIN
  -- Vérifie que l'utilisateur a assez de crédits
  IF (SELECT credits FROM public.profiles WHERE id = p_user_id) < 1 THEN
    RAISE EXCEPTION 'insufficient_credits';
  END IF;

  -- Décrémente
  UPDATE public.profiles
  SET credits = credits - 1,
      updated_at = now()
  WHERE id = p_user_id;

  -- Log la transaction
  INSERT INTO public.credit_transactions (user_id, amount, reason, video_id)
  VALUES (p_user_id, -1, 'video_generated', p_video_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ------------------------------------------------------------
-- 8. STORAGE — bucket videos
-- ------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public)
VALUES ('videos', 'videos', true)
ON CONFLICT (id) DO NOTHING;

-- Seul le service role peut uploader (via le backend)
CREATE POLICY "videos_storage_insert_service" ON storage.objects
  FOR INSERT TO service_role
  WITH CHECK (bucket_id = 'videos');

CREATE POLICY "videos_storage_update_service" ON storage.objects
  FOR UPDATE TO service_role
  USING (bucket_id = 'videos');

-- Tout le monde peut lire (vidéos publiques)
CREATE POLICY "videos_storage_select_public" ON storage.objects
  FOR SELECT USING (bucket_id = 'videos');