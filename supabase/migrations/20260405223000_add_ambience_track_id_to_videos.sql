ALTER TABLE IF EXISTS public.videos
ADD COLUMN IF NOT EXISTS ambience_track_id text
CHECK (
	ambience_track_id IS NULL
	OR ambience_track_id IN (
		'limanal-voicemod',
		'bleach-slowed',
		'swimming-flawed-mangoes',
		'where-is-my-mind-slowed',
		'idea-22',
		'dramamine-flawed-mangoes',
		'dont-stop-slowed',
		'backrooms-lovely-bastards',
		'warm-nights-xori',
		'temporex-numbers',
		'burning-memory',
		'aquatic-ambience',
		'7-weeks-3-days'
	)
);

COMMENT ON COLUMN public.videos.ambience_track_id IS 'Optional ambience music preset mixed under the final assembled video.';
