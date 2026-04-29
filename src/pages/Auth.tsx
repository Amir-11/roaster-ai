import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { toast } from "sonner";
import { z } from "zod";

const schema = z.object({
  email: z.string().email("Invalid email").max(255),
  password: z.string().min(6, "Min 6 chars").max(72),
});

export default function Auth() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setLoading(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/roast` },
        });
        if (error) throw error;
        toast.success("Account created.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      nav("/roast");
    } catch (err: any) {
      toast.error(err?.message ?? "Auth failed");
    } finally {
      setLoading(false);
    }
  };

  const google = async () => {
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/roast` });
    if (result.error) toast.error("Google sign-in failed");
    else if (!result.redirected) nav("/roast");
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 scanlines">
      <div className="w-full max-w-md">
        <Link to="/" className="block text-center mb-10">
          <span className="font-display text-4xl text-primary">ROASTER</span>
          <span className="font-mono text-xs text-muted-foreground tracking-[0.2em]">.AI</span>
        </Link>

        <div className="border border-hairline bg-surface p-8">
          <p className="font-mono text-xs text-muted-foreground tracking-[0.2em] mb-1">
            [ {mode === "signin" ? "ACCESS TERMINAL" : "REGISTER OPERATOR"} ]
          </p>
          <h1 className="font-display text-3xl mb-6">{mode === "signin" ? "ENTER" : "ENLIST"}</h1>

          <button
            onClick={google}
            className="w-full font-mono text-sm py-3 border border-hairline-bright hover:border-primary hover:text-primary mb-4"
          >
            CONTINUE WITH GOOGLE
          </button>

          <div className="flex items-center gap-3 my-4">
            <div className="flex-1 h-px bg-hairline" />
            <span className="font-mono text-[10px] text-muted-foreground">OR</span>
            <div className="flex-1 h-px bg-hairline" />
          </div>

          <form onSubmit={submit} className="space-y-3">
            <div>
              <label className="font-mono text-[10px] text-muted-foreground tracking-[0.2em]">EMAIL</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-background border border-hairline-bright px-3 py-2 font-mono text-sm focus:outline-none focus:border-primary"
                autoComplete="email"
              />
            </div>
            <div>
              <label className="font-mono text-[10px] text-muted-foreground tracking-[0.2em]">PASSWORD</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-background border border-hairline-bright px-3 py-2 font-mono text-sm focus:outline-none focus:border-primary"
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full font-mono text-sm py-3 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {loading ? "..." : mode === "signin" ? "ENTER →" : "ENLIST →"}
            </button>
          </form>

          <button
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
            className="w-full mt-4 font-mono text-xs text-muted-foreground hover:text-primary"
          >
            {mode === "signin" ? "› No account? Enlist." : "› Have an account? Enter."}
          </button>
        </div>
      </div>
    </div>
  );
}
