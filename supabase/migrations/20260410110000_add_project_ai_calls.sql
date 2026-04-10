CREATE TABLE public.project_ai_calls (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  scene_id uuid,
  trace_group_id uuid NOT NULL,
  step text NOT NULL
    CHECK (step = ANY (ARRAY[
      'decompose'::text,
      'generate_image'::text,
      'generate_video'::text
    ])),
  request_kind text
    CHECK (request_kind IS NULL OR request_kind = ANY (ARRAY[
      'initial'::text,
      'json_retry'::text
    ])),
  provider text NOT NULL,
  model text,
  status text NOT NULL
    CHECK (status = ANY (ARRAY['success'::text, 'error'::text])),
  input_tokens integer,
  output_tokens integer,
  total_tokens integer,
  cost_usd numeric(12, 6),
  latency_ms integer,
  started_at timestamp with time zone NOT NULL DEFAULT now(),
  finished_at timestamp with time zone,
  system_prompt text,
  user_prompt text,
  final_prompt text,
  request_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  response_payload jsonb,
  response_text text,
  error_message text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT project_ai_calls_pkey PRIMARY KEY (id)
);

CREATE INDEX idx_project_ai_calls_project_id_created_at
  ON public.project_ai_calls(project_id, created_at DESC);
CREATE INDEX idx_project_ai_calls_project_scene_created_at
  ON public.project_ai_calls(project_id, scene_id, created_at DESC);
CREATE INDEX idx_project_ai_calls_trace_group_id
  ON public.project_ai_calls(trace_group_id);
CREATE INDEX idx_project_ai_calls_step_created_at
  ON public.project_ai_calls(step, created_at DESC);

ALTER TABLE public.project_ai_calls ENABLE ROW LEVEL SECURITY;

CREATE POLICY "project_ai_calls_select_own" ON public.project_ai_calls
  FOR SELECT USING (
    project_id IS NOT NULL AND EXISTS (
      SELECT 1
      FROM public.projects p
      WHERE p.id = project_ai_calls.project_id
        AND p.user_id = auth.uid()
    )
  );
