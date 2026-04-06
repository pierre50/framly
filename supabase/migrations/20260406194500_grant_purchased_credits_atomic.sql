CREATE UNIQUE INDEX IF NOT EXISTS idx_credit_transactions_stripe_payment_intent_unique
  ON public.credit_transactions (stripe_payment_intent_id)
  WHERE stripe_payment_intent_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.grant_purchased_credits(
  p_user_id uuid,
  p_credits_amount integer,
  p_stripe_payment_intent_id text
)
RETURNS boolean AS $$
DECLARE
  inserted_count integer := 0;
BEGIN
  IF p_credits_amount <= 0 THEN
    RAISE EXCEPTION 'credits_amount_must_be_positive';
  END IF;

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
    RETURN false;
  END IF;

  UPDATE public.profiles
  SET credits = credits + p_credits_amount,
      updated_at = now()
  WHERE id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'profile_not_found';
  END IF;

  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

REVOKE ALL ON FUNCTION public.grant_purchased_credits(uuid, integer, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.grant_purchased_credits(uuid, integer, text) FROM anon;
REVOKE ALL ON FUNCTION public.grant_purchased_credits(uuid, integer, text) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.grant_purchased_credits(uuid, integer, text) TO service_role;
