ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS display_name text,
  ADD COLUMN IF NOT EXISTS avatar_url text,
  ADD COLUMN IF NOT EXISTS language text NOT NULL DEFAULT 'en',
  ADD COLUMN IF NOT EXISTS default_domain text NOT NULL DEFAULT 'generic',
  ADD COLUMN IF NOT EXISTS tone text NOT NULL DEFAULT 'sharp',
  ADD COLUMN IF NOT EXISTS about_me text;