ALTER TABLE public.videos
DROP CONSTRAINT IF EXISTS videos_visual_style_check;

ALTER TABLE public.videos
ALTER COLUMN visual_style SET DEFAULT 'none';

ALTER TABLE public.videos
ADD CONSTRAINT videos_visual_style_check CHECK (
	visual_style IN (
		'none',
		'what_if',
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
	'Visual treatment preset for prompts and rendering. Canonical values are none, what_if, dreamcore, liminal, weirdcore, analog_horror, archive_vhs, ps2, disposable_film, editorial; legacy values readable, cinematic, dream, surreal remain accepted for compatibility.';
