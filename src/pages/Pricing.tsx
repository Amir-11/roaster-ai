import TopBar from "@/components/TopBar";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useState } from "react";

export default function Pricing() {
  const { user, profile, refreshProfile } = useAuth();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);

  const upgrade = async () => {
    if (!user) { nav("/auth"); return; }
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("upgrade", { body: {} });
      if (error) throw error;
      await refreshProfile();
      toast.success("Pro activated. Strict mode unlocked.");
      nav("/roast");
    } catch (e: any) {
      toast.error(e?.message ?? "Upgrade failed");
    } finally {
      setBusy(false);
    }
  };

  const isPro = profile?.tier === "pro";

  const tiers = [
    {
      name: "FREE",
      price: "$0",
      sub: "/forever",
      features: ["2 roasts per month", "1 post-mortem per month", "Decision map", "GO/NO-GO verdict"],
      cta: isPro ? "DOWNGRADE (CONTACT)" : user ? "CURRENT TIER" : "START FREE",
      action: () => (user ? null : nav("/auth")),
      disabled: true,
      accent: false,
    },
    {
      name: "PRO",
      price: "$29",
      sub: "/month · or $199/yr",
      features: [
        "UNLIMITED roasts",
        "UNLIMITED post-mortems",
        "Full Decision Journal",
        "Sharpness trend analytics",
        "Recurring weak-point analysis",
        "Fatal flaw + share cards",
      ],
      cta: isPro ? "ACTIVE" : "UPGRADE →",
      action: upgrade,
      disabled: isPro || busy,
      accent: true,
    },
  ];

  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="max-w-[1400px] mx-auto px-6 py-16">
        <p className="font-mono text-[10px] text-muted-foreground tracking-[0.3em] text-center">[ PRICING ]</p>
        <h1 className="font-display text-7xl text-center mt-2">PAY TO BE WRONG.</h1>
        <p className="font-mono text-sm text-muted-foreground text-center max-w-xl mx-auto mt-4">
          The free tier is enough to feel it. Pro is for operators who run this on every move.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-hairline border border-hairline mt-12 max-w-3xl mx-auto">
          {tiers.map((t) => (
            <div key={t.name} className={`bg-background p-8 ${t.accent ? "relative" : ""}`}>
              {t.accent && (
                <span className="absolute top-4 right-4 font-mono text-[10px] text-primary tracking-[0.2em]">[ RECOMMENDED ]</span>
              )}
              <p className="font-display text-3xl text-primary">{t.name}</p>
              <p className="mt-4">
                <span className="font-display text-6xl">{t.price}</span>
                <span className="font-mono text-xs text-muted-foreground ml-1">{t.sub}</span>
              </p>
              <ul className="mt-6 space-y-2 min-h-[180px]">
                {t.features.map((f) => (
                  <li key={f} className="font-mono text-xs flex gap-2">
                    <span className={t.accent ? "text-primary" : "text-muted-foreground"}>›</span>
                    {f}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => t.action && t.action()}
                disabled={t.disabled && !t.accent && !!user}
                className={`mt-8 w-full font-mono text-sm py-3 ${
                  t.accent
                    ? "bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                    : "border border-hairline-bright hover:border-primary hover:text-primary disabled:opacity-50"
                }`}
              >
                {busy && t.accent ? "..." : t.cta}
              </button>
            </div>
          ))}
        </div>

        <p className="font-mono text-[10px] text-muted-foreground text-center mt-8 tracking-[0.2em]">
          // upgrade is currently a managed test flow. real stripe checkout drops next.
        </p>
      </main>
    </div>
  );
}
