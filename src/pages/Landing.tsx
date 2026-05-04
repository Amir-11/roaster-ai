import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import TopBar from "@/components/TopBar";
import Footer from "@/components/Footer";
import RoasterAvatar, { AvatarMood } from "@/components/RoasterAvatar";
import { supabase } from "@/integrations/supabase/client";

const ROAST_LINES = [
  "size too large. one bad print and you're out of the game.",
  "that's not a worst case. that's a preference.",
  "you know your loss behavior and you're sizing 20% into one play.",
  "most likely and best case are the same answer. try again.",
  "the stop is the decision. not the entry.",
];

const CASES = [
  {
    n: "01", title: "THE FTX YIELD TRAP", date: "Nov 2022",
    move: "Keeping entire crypto portfolio on FTX for 8% APY.",
    q1: "I earn safe 8% yield while market is choppy.",
    q2: "Funds custodied by unregulated offshore entity.",
    q3: "FTX goes insolvent. I lose 100% of my net worth.",
    verdict: "NO-GO",
    reason: "Risking 100% of capital to earn 8% is picking up pennies in front of a steamroller. Zero survivability.",
    reality: "FTX halted withdrawals Nov 8. Billions evaporated in 48 hours.",
  },
  {
    n: "02", title: "DOGECOIN SNL TOP", date: "May 2021",
    move: "Buying Doge at $0.71 the night Elon goes on SNL.",
    q1: "Elon hypes it. Retail pumps it. I make 40%.",
    q2: "Event is priced in. This is a sell-the-news.",
    q3: "Whales dump. Price crashes 50%. I'm the exit liquidity.",
    verdict: "NO-GO",
    reason: "Buying a scheduled public event at all-time highs makes you the exit liquidity. The trade was over before you entered.",
    reality: "Price tanked from $0.73 to $0.43 during the broadcast.",
  },
  {
    n: "03", title: "THE BIG SHORT", date: "2007",
    move: "Michael Burry buying Credit Default Swaps against subprime mortgages.",
    q1: "Bubble pops. Swaps pay out 100x premium.",
    q2: "Market stays irrational longer than expected. I bleed premium for months.",
    q3: "Market never crashes. I lose the defined premium only. Fund survives.",
    verdict: "GO",
    reason: "Massive asymmetric upside. Strictly defined survivable downside. The math is there.",
    reality: "Housing collapsed 2008. Burry made $700M profit.",
  },
  {
    n: "04", title: "PANDEMIC OIL SHORT", date: "April 2020",
    move: "Shorting oil futures as global lockdowns begin.",
    q1: "Demand goes to zero. Storage fills. Price plummets.",
    q2: "OPEC cuts production to stabilize. Trade closes at minor loss.",
    q3: "Lockdowns end early. Demand surges. Stopped out at strict 2% portfolio loss.",
    verdict: "GO",
    reason: "Sound macro thesis. Hard stop-loss guarantees survivability regardless of volatility. The mechanism exists.",
    reality: "WTI Crude crashed to -$37/barrel.",
  },
];

export default function Landing() {
  const [line, setLine] = useState(0);
  const [mood, setMood] = useState<AvatarMood>("idle");
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    const moods: AvatarMood[] = ["idle", "thinking", "roasting", "nogo", "idle"];
    let i = 0;
    const t = setInterval(() => {
      i = (i + 1) % ROAST_LINES.length;
      setLine(i);
      setMood(moods[i % moods.length]);
    }, 4000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.rpc("total_decisions_count" as any);
      if (typeof data === "number") setCount(data);
      else if (data) setCount(Number(data));
    })();
  }, []);

  return (
    <div className="min-h-screen scanlines">
      <TopBar />
      <main className="max-w-[1400px] mx-auto px-4 sm:px-6">
        {/* HERO */}
        <section className="pt-12 sm:pt-24 pb-16 sm:pb-32 grid grid-cols-12 gap-6 sm:gap-8">
          <div className="col-span-12 lg:col-span-8">
            <p className="font-mono text-[10px] sm:text-xs text-muted-foreground tracking-[0.3em] mb-4 sm:mb-6">
              [ PRECISION RISK MANAGEMENT AGENT / v1.0 ]
            </p>
            <h1 className="font-display text-5xl sm:text-7xl md:text-9xl leading-[0.9] sm:leading-[0.85] text-foreground">
              DON'T TRUST<br />
              <span className="text-primary">YOURSELF.</span><br />
              GET ROASTED.
            </h1>
            <p className="font-mono text-sm md:text-base text-muted-foreground mt-8 max-w-xl leading-relaxed">
              A merciless AI agent that pressure-tests your decisions before you make them.
              Three questions. One verdict. <span className="text-primary">GO</span> or{" "}
              <span className="text-nogo">NO-GO</span>.
            </p>

            {count !== null && (
              <p className="font-mono text-[10px] mt-3 tracking-[0.3em]" style={{ color: "#1A1A1A" }}>
                {count.toLocaleString()} DECISIONS ROASTED
              </p>
            )}

            {/* Live demo strip */}
            <div className="mt-8 border border-hairline bg-surface p-4 flex items-center gap-4 max-w-xl">
              <RoasterAvatar mood={mood} size={48} />
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[10px] text-muted-foreground tracking-[0.25em] mb-1">» ROASTER</p>
                <p key={line} className="font-mono text-sm sm:text-base text-foreground fade-up" style={{ minHeight: 22 }}>
                  {ROAST_LINES[line]}
                </p>
              </div>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-3">
              <Link to="/auth" className="font-mono text-sm px-6 py-3 bg-primary text-primary-foreground hover:bg-primary/90 border border-primary">
                INITIATE ROAST →
              </Link>
            </div>
          </div>

          <aside className="col-span-12 lg:col-span-4 flex flex-col gap-4">
            <div className="border border-hairline bg-surface p-5">
              <div className="flex items-center justify-between mb-4">
                <p className="font-mono text-[10px] text-muted-foreground tracking-[0.3em]">// SYSTEM STATUS</p>
                <span className="flex items-center gap-1.5 font-mono text-[10px] text-go">
                  <span className="w-1.5 h-1.5 rounded-full bg-go animate-pulse" /> ONLINE
                </span>
              </div>
              <div className="grid grid-cols-3 gap-px bg-hairline border border-hairline">
                {[["UPTIME", "99.9%"], ["LATENCY", "~2s"], ["BIAS", "0%"]].map(([k, v]) => (
                  <div key={k} className="bg-background p-3 text-center">
                    <p className="font-display text-lg text-primary leading-none">{v}</p>
                    <p className="font-mono text-[9px] text-muted-foreground tracking-[0.2em] mt-1">{k}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t border-hairline">
                <p className="font-mono text-[10px] text-muted-foreground tracking-[0.25em] mb-2">» LAST VERDICT</p>
                <div className="flex items-baseline gap-3">
                  <span className="font-display text-3xl text-nogo">NO-GO</span>
                  <span className="font-mono text-[10px] text-muted-foreground">SHARPNESS 34/100</span>
                </div>
                <p className="font-mono text-[11px] text-muted-foreground mt-2 leading-relaxed">
                  "no kill condition. no base rate. that's a prayer, not a plan."
                </p>
              </div>
            </div>

            <div className="border border-hairline bg-surface p-6">
              <p className="font-mono text-xs text-muted-foreground mb-4">// THE FRAMEWORK</p>
              {[
                ["Q1", "THE WIN", "Best case. Magnitude. Probability.", "text-primary"],
                ["Q2", "THE REAL", "Most likely. Evidence. Off optimism.", "text-foreground"],
                ["Q3", "THE HIT", "Worst case. Drawdown. Kill condition.", "text-nogo"],
              ].map(([k, t, d, c]) => (
                <div key={k} className="border-t border-hairline py-3 first:border-t-0">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-xs text-muted-foreground">{k}</span>
                    <span className={`font-display text-2xl ${c}`}>{t}</span>
                  </div>
                  <p className="font-mono text-xs text-muted-foreground mt-1">{d}</p>
                </div>
              ))}
            </div>
          </aside>
        </section>

        {/* MEET ROASTER */}
        <section className="border-t border-hairline py-16 sm:py-24 grid grid-cols-12 gap-6 sm:gap-8">
          <div className="col-span-12 md:col-span-5 flex md:block items-start gap-4">
            <div className="shrink-0"><RoasterAvatar mood="roasting" size={120} /></div>
            <div>
              <p className="font-mono text-[10px] sm:text-xs text-muted-foreground tracking-[0.3em] mb-2 sm:mb-4 mt-2 md:mt-6">[ MEET ROASTER ]</p>
              <h2 className="font-display text-3xl sm:text-5xl leading-tight">YOUR <span className="text-primary">ANTI-HYPE</span> AGENT.</h2>
            </div>
          </div>
          <div className="col-span-12 md:col-span-7 space-y-4 sm:space-y-5">
            <p className="font-mono text-sm sm:text-base text-foreground leading-relaxed">
              ROASTER is an AI built for one job: <span className="text-primary">stress-test the bets you're about to make</span>.
              Trades, pivots, hires, quits, big spends — anything reversible only at high cost.
            </p>
            <p className="font-mono text-sm text-muted-foreground leading-relaxed">
              No therapy. No vibes. No "you got this." It cross-examines you in three rounds —
              <span className="text-foreground"> the win, the real, the hit</span> — flags every weak point,
              and ships a final <span className="text-go">GO</span> / <span className="text-nogo">NO-GO</span> verdict
              with a single fatal flaw.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-hairline border border-hairline mt-4">
              {[["3 ROUNDS", "Win · Real · Hit"], ["1 VERDICT", "GO or NO-GO"], ["0 VIBES", "Evidence only"]].map(([t, d]) => (
                <div key={t} className="bg-background p-4">
                  <p className="font-display text-xl text-primary">{t}</p>
                  <p className="font-mono text-[11px] text-muted-foreground mt-1">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="border-t border-hairline py-16 sm:py-24">
          <p className="font-mono text-[10px] sm:text-xs text-muted-foreground tracking-[0.3em] mb-6 sm:mb-10">
            [ HOW IT WORKS / 60 SECONDS ]
          </p>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-px bg-hairline border border-hairline">
            {[
              ["01", "DROP THE PLAN", "One line. Action + asset + size. No essays."],
              ["02", "GET INTERROGATED", "ROASTER probes win, base case, and worst case."],
              ["03", "WATCH THE FLAGS", "Weak points stream live. Sharpness score updates."],
              ["04", "GET THE VERDICT", "GO / NO-GO with the one fatal flaw."],
            ].map(([n, t, d]) => (
              <div key={n} className="bg-background p-5">
                <p className="font-mono text-[10px] text-muted-foreground tracking-[0.3em]">{n}</p>
                <p className="font-display text-xl sm:text-2xl text-foreground mt-2">{t}</p>
                <p className="font-mono text-xs text-muted-foreground mt-2 leading-relaxed">{d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* HISTORICAL ROASTS */}
        <section className="border-t border-hairline py-16 sm:py-24">
          <p className="font-mono text-[10px] sm:text-xs text-muted-foreground tracking-[0.3em] mb-2">[ HISTORICAL ROASTS ]</p>
          <h2 className="font-display text-3xl sm:text-5xl mb-8 sm:mb-10">THE FRAMEWORK DOESN'T LIE.</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-hairline border border-hairline">
            {CASES.map((c) => {
              const isGo = c.verdict === "GO";
              return (
                <article key={c.n} className="bg-background p-6">
                  <div className="flex items-baseline justify-between mb-2">
                    <p className="font-mono text-[10px] text-muted-foreground tracking-[0.3em]">CASE {c.n}</p>
                    <p className="font-mono text-[10px] text-muted-foreground">{c.date}</p>
                  </div>
                  <h3 className="font-display text-2xl text-primary mb-2">{c.title}</h3>
                  <p className="font-mono text-sm text-foreground mb-4 leading-relaxed">
                    <span className="text-muted-foreground">// </span>{c.move}
                  </p>
                  <div className="space-y-1 mb-4">
                    {[["Q1", c.q1], ["Q2", c.q2], ["Q3", c.q3]].map(([k, v]) => (
                      <p key={k} className="font-mono text-[11px] text-muted-foreground leading-relaxed">
                        <span className="text-foreground">{k}:</span> "{v}"
                      </p>
                    ))}
                  </div>
                  <span className={`inline-block font-display text-2xl ${isGo ? "text-go" : "text-nogo"} border-2 px-3 py-1 ${isGo ? "border-go" : "border-nogo"}`}>
                    {c.verdict}
                  </span>
                  <p className="font-mono text-[11px] text-muted-foreground mt-3 italic leading-relaxed">"{c.reason}"</p>
                  <p className="font-mono text-[11px] text-primary mt-3 leading-relaxed">
                    REALITY: {c.reality}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* WHO */}
        <section className="border-t border-hairline py-16 sm:py-24 grid grid-cols-12 gap-6 sm:gap-8">
          <div className="col-span-12 md:col-span-4">
            <p className="font-mono text-[10px] sm:text-xs text-muted-foreground tracking-[0.3em] mb-4">[ FOR ]</p>
            <h2 className="font-display text-4xl sm:text-5xl">PEOPLE WHO MAKE BETS.</h2>
          </div>
          <div className="col-span-12 md:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-px bg-hairline border border-hairline">
            {[
              ["TRADERS", "Before you click buy. Before you size up. Before FOMO wins."],
              ["FOUNDERS", "Pivot, hire, raise, quit. Pressure-test the move first."],
              ["OPERATORS", "Big personal calls. Career moves. Capital allocation."],
            ].map(([t, d]) => (
              <div key={t} className="bg-background p-6">
                <p className="font-display text-2xl text-primary">{t}</p>
                <p className="font-mono text-xs text-muted-foreground mt-3 leading-relaxed">{d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="border-t border-hairline py-20 sm:py-32 text-center">
          <p className="font-mono text-[10px] sm:text-xs text-muted-foreground tracking-[0.3em] mb-4 sm:mb-6">
            [ NO MOTIVATION. NO HAND-HOLDING. ONLY EVIDENCE. ]
          </p>
          <h2 className="font-display text-4xl sm:text-6xl md:text-8xl">
            READY TO BE <span className="text-nogo">WRONG</span>?
          </h2>
          <Link to="/auth" className="inline-block mt-8 sm:mt-10 font-mono text-sm px-6 sm:px-8 py-3 sm:py-4 bg-primary text-primary-foreground hover:bg-primary/90">
            START YOUR FIRST ROAST →
          </Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
