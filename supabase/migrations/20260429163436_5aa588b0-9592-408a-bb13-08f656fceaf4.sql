-- Tier enum
CREATE TYPE public.user_tier AS ENUM ('free', 'pro');
CREATE TYPE public.verdict_type AS ENUM ('GO', 'NO-GO');

-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  tier public.user_tier NOT NULL DEFAULT 'free',
  total_roasts INTEGER NOT NULL DEFAULT 0,
  monthly_roasts INTEGER NOT NULL DEFAULT 0,
  monthly_reset_at TIMESTAMPTZ NOT NULL DEFAULT date_trunc('month', now()) + interval '1 month',
  avg_sharpness NUMERIC NOT NULL DEFAULT 0,
  strict_mode BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own profile select" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "own profile insert" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Decisions / roast journal
CREATE TABLE public.decisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  decision_label TEXT NOT NULL,
  verdict public.verdict_type NOT NULL,
  verdict_reason TEXT,
  sharpness_score INTEGER NOT NULL DEFAULT 0,
  weak_points JSONB NOT NULL DEFAULT '[]'::jsonb,
  full_transcript JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.decisions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own decisions select" ON public.decisions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own decisions insert" ON public.decisions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own decisions delete" ON public.decisions FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX decisions_user_created_idx ON public.decisions(user_id, created_at DESC);

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email) VALUES (NEW.id, NEW.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();