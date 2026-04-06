ALTER TABLE public.videos
DROP CONSTRAINT IF EXISTS videos_visual_style_check;

ALTER TABLE public.videos
ADD CONSTRAINT videos_visual_style_check CHECK (
	visual_style IN (
		'none',
		'historical',
		'science',
		'documentary',
		'construction',
		'before_after',
		'restoration',
		'makeover',
		'what_if',
		'mashup',
		'absurd',
		'body',
		'mental',
		'pov',
		'dreamcore',
		'liminal',
		'weirdcore',
		'analog_horror',
		'archive_vhs',
		'ps2',
		'disposable_film',
		'editorial',
		'readable',
		'cinematic',
		'dream',
		'surreal'
	)
);

COMMENT ON COLUMN public.videos.visual_style IS
	'Video type / treatment preset persisted on the video. Supports category-driven types such as historical, construction, mashup, body, plus atmosphere styles and legacy values for compatibility.';
