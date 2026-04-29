import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import TopBar from "@/components/TopBar";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip } from "recharts";
import { Link } from "react-router-dom";

type Decision = {
  id: string;
  decision_label: string;
  verdict: "GO" | "NO-GO";
  verdict_reason: string | null;
  sharpness_score: number;
  weak_points: string[];
  created_at: string;
};

export default function Journal() {
  const { user, profile, loading } = useAuth();
  const nav = useNavigate();
  const [items, setItems] = useState<Decision[]>([]);
  const [pending, setPending] = useState(true);

  useEffect(() => {
    if (!loading && !user) nav("/auth");
  }, [user, loading, nav]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("decisions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      setItems((data ?? []) as Decision[]);
      setPending(false);
    })();
  }, [user]);

  const isPro = profile?.tier === "pro";

  const chartData = useMemo(
    () =>
      [...items]
        .reverse()
        .map((d, i) => ({ x: i + 1, sharpness: d.sharpness_score, label: d.decision_label.slice(0, 20) })),
    [items],
  );

  const weakFreq = useMemo(() => {
    const m = new Map<string, number>();
    items.forEach((d) => (d.weak_points || []).forEach((w) => m.set(w, (m.get(w) ?? 0) + 1)));
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [items]);

  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="max-w-[1400px] mx-auto px-6 py-10">
        <p className="font-mono text-[10px] text-muted-foreground tracking-[0.3em]">[ DECISION JOURNAL ]</p>
        <h1 className="font-display text-6xl mt-2">YOUR RECEIPTS.</h1>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-hairline border border-hairline mt-8">
          {[
            ["TOTAL ROASTS", profile?.total_roasts ?? 0],
            ["AVG SHARPNESS", Math.round(profile?.avg_sharpness ?? 0)],
            ["GO VERDICTS", items.filter((i) => i.verdict === "GO").length],
            ["NO-GO VERDICTS", items.filter((i) => i.verdict === "NO-GO").length],
          ].map(([k, v]) => (
            <div key={k as string} className="bg-background p-5">
              <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em]">{k}</p>
              <p className="font-display text-4xl mt-1">{v}</p>
            </div>
          ))}
        </div>

        {/* Chart (Pro only) */}
        <section className="mt-10 border border-hairline bg-surface p-6 relative">
          <div className="flex items-center justify-between mb-4">
            <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em]">[ SHARPNESS TREND ]</p>
            {!isPro && <span className="font-mono text-[10px] text-primary">[ PRO ]</span>}
          </div>
          <div className={`h-64 ${!isPro ? "blur-sm pointer-events-none" : ""}`}>
            {chartData.length > 1 ? (
              <ResponsiveContainer>
                <LineChart data={chartData} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
                  <CartesianGrid stroke="hsl(var(--hairline))" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="x" stroke="hsl(var(--muted-foreground))" fontSize={10} tickLine={false} axisLine={{ stroke: "hsl(var(--hairline))" }} />
                  <YAxis domain={[0, 100]} stroke="hsl(var(--muted-foreground))" fontSize={10} tickLine={false} axisLine={{ stroke: "hsl(var(--hairline))" }} />
                  <Tooltip
                    contentStyle={{ background: "hsl(var(--surface))", border: "1px solid hsl(var(--hairline-bright))", borderRadius: 0, fontFamily: "IBM Plex Mono", fontSize: 12 }}
                    labelStyle={{ color: "hsl(var(--muted-foreground))" }}
                  />
                  <Line type="monotone" dataKey="sharpness" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ fill: "hsl(var(--primary))", r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="font-mono text-xs text-muted-foreground">// not enough data points yet</p>
            )}
          </div>
          {!isPro && (
            <div className="absolute inset-0 flex items-center justify-center">
              <Link to="/pricing" className="font-mono text-sm px-6 py-3 bg-primary text-primary-foreground hover:bg-primary/90">
                UPGRADE TO PRO TO UNLOCK →
              </Link>
            </div>
          )}
        </section>

        {/* Recurring weak points */}
        <section className="mt-10 border border-hairline bg-surface p-6">
          <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em] mb-4">[ RECURRING WEAK POINTS ]</p>
          {weakFreq.length === 0 ? (
            <p className="font-mono text-xs text-muted-foreground">// no patterns yet</p>
          ) : (
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {weakFreq.map(([w, c]) => (
                <li key={w} className="flex items-center justify-between border-b border-hairline py-2">
                  <span className="font-mono text-sm text-nogo">× {w}</span>
                  <span className="font-mono text-xs text-muted-foreground">×{c}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* List */}
        <section className="mt-10">
          <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em] mb-4">[ RECENT DECISIONS ]</p>
          {pending ? (
            <p className="font-mono text-xs text-muted-foreground">loading…</p>
          ) : items.length === 0 ? (
            <p className="font-mono text-xs text-muted-foreground">// no roasts yet. <Link to="/roast" className="text-primary">start one →</Link></p>
          ) : (
            <ul className="border border-hairline">
              {items.map((d) => (
                <li key={d.id} className="border-b border-hairline last:border-b-0 px-4 py-4 flex items-center gap-4 hover:bg-surface">
                  <span className={`font-display text-2xl w-20 ${d.verdict === "GO" ? "text-go" : "text-nogo"}`}>{d.verdict}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-mono text-sm truncate">{d.decision_label}</p>
                    <p className="font-mono text-xs text-muted-foreground truncate">{d.verdict_reason}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-2xl text-primary leading-none">{d.sharpness_score}</p>
                    <p className="font-mono text-[10px] text-muted-foreground mt-0.5">{new Date(d.created_at).toLocaleDateString()}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
