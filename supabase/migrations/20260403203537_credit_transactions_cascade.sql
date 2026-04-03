-- credit_transactions.video_id : ajoute ON DELETE CASCADE
-- Quand une vidéo est supprimée, ses transactions associées le sont aussi automatiquement.

ALTER TABLE public.credit_transactions
  DROP CONSTRAINT IF EXISTS credit_transactions_video_id_fkey;

ALTER TABLE public.credit_transactions
  ADD CONSTRAINT credit_transactions_video_id_fkey
  FOREIGN KEY (video_id)
  REFERENCES public.videos(id)
  ON DELETE CASCADE;
