ALTER TABLE public.project_ai_calls
  DROP CONSTRAINT IF EXISTS project_ai_calls_step_check;

ALTER TABLE public.project_ai_calls
  ADD CONSTRAINT project_ai_calls_step_check
  CHECK (step = ANY (ARRAY[
    'decompose'::text,
    'generate_audio'::text,
    'generate_image'::text,
    'generate_video'::text
  ]));

ALTER TABLE public.project_ai_calls
  DROP CONSTRAINT IF EXISTS project_ai_calls_request_kind_check;

ALTER TABLE public.project_ai_calls
  ADD CONSTRAINT project_ai_calls_request_kind_check
  CHECK (request_kind IS NULL OR request_kind = ANY (ARRAY[
    'initial'::text,
    'json_retry'::text,
    'quality_retry'::text,
    'safety_rewrite'::text,
    'media_prompts'::text,
    'visual_bible'::text
  ]));
