-- Le lancement d'un nouveau projet video consomme desormais 5 credits.

CREATE OR REPLACE FUNCTION public.consume_credit(
  p_user_id uuid,
  p_video_id uuid
)
RETURNS void AS $$
DECLARE
  v_credit_cost integer := 5;
BEGIN
  IF (SELECT credits FROM public.profiles WHERE id = p_user_id) < v_credit_cost THEN
    RAISE EXCEPTION 'insufficient_credits';
  END IF;

  UPDATE public.profiles
  SET credits = credits - v_credit_cost,
      updated_at = now()
  WHERE id = p_user_id;

  INSERT INTO public.credit_transactions (user_id, amount, reason, video_id)
  VALUES (p_user_id, -v_credit_cost, 'video_generated', p_video_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
