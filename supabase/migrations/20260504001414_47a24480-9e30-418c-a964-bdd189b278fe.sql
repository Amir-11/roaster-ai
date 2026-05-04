
ALTER TABLE public.decisions
  ADD COLUMN IF NOT EXISTS domain text NOT NULL DEFAULT 'generic',
  ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'ROAST',
  ADD COLUMN IF NOT EXISTS fatal_flaw text,
  ADD COLUMN IF NOT EXISTS condition text,
  ADD COLUMN IF NOT EXISTS outcome text,
  ADD COLUMN IF NOT EXISTS diagnosis text,
  ADD COLUMN IF NOT EXISTS one_thing_to_change text;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS monthly_postmortems integer NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.total_decisions_count()
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT count(*)::bigint FROM public.decisions;
$$;

GRANT EXECUTE ON FUNCTION public.total_decisions_count() TO anon, authenticated;
