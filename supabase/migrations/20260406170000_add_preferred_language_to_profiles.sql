alter table public.profiles
add column if not exists preferred_language text not null default 'fr'
check (preferred_language = any (array['fr'::text, 'en'::text]));
