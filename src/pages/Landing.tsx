import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import TopBar from "@/components/TopBar";
import RoasterAvatar, { AvatarMood } from "@/components/RoasterAvatar";

const ROAST_LINES = [
  "‘probably’ is not a probability. give me a number.",
  "‘soon’ is a vibe, not a timeframe.",
  "you have no kill condition. that's not a trade, it's a prayer.",
  "size too large. one bad print and you're out of the game.",
  "convince me you're not the exit liquidity.",
  "hope is not a strategy. numbers are.",
];

export default function Landing() {
  const [line, setLine] = useState(0);
  const [mood, setMood] = useState<AvatarMood>("idle");

  useEffect(() => {
    const moods: AvatarMood[] = ["idle", "thinking", "roasting", "nogo", "idle"];
    let i = 0;
    const t = setInterval(() => {
      i = (i + 1) % ROAST_LINES.length;
      setLine(i);
      setMood(moods[i % moods.length]);
    }, 2800);
    return () => clearInterval(t);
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

            {/* Live demo strip */}
            <div className="mt-8 border border-hairline bg-surface p-4 flex items-center gap-4 max-w-xl">
              <RoasterAvatar mood={mood} size={48} />
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[10px] text-muted-foreground tracking-[0.25em] mb-1">» ROASTER</p>
                <p key={line} className="font-mono text-sm text-foreground fade-up truncate">
                  {ROAST_LINES[line]}
                </p>
              </div>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-3">
              <Link
                to="/auth"
                className="font-mono text-sm px-6 py-3 bg-primary text-primary-foreground hover:bg-primary/90 border border-primary"
              >
                INITIATE ROAST →
              </Link>
              <Link
                to="/pricing"
                className="font-mono text-sm px-6 py-3 border border-hairline-bright text-foreground hover:border-primary hover:text-primary"
              >
                PRICING
              </Link>
            </div>
          </div>

          <aside className="col-span-12 lg:col-span-4 flex flex-col gap-4">
            {/* Status panel */}
            <div className="border border-hairline bg-surface p-5">
              <div className="flex items-center justify-between mb-4">
                <p className="font-mono text-[10px] text-muted-foreground tracking-[0.3em]">// SYSTEM STATUS</p>
                <span className="flex items-center gap-1.5 font-mono text-[10px] text-go">
                  <span className="w-1.5 h-1.5 rounded-full bg-go animate-pulse" /> ONLINE
                </span>
              </div>
              <div className="grid grid-cols-3 gap-px bg-hairline border border-hairline">
                {[
                  ["UPTIME", "99.9%"],
                  ["LATENCY", "~2s"],
                  ["BIAS", "0%"],
                ].map(([k, v]) => (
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

            {/* Framework */}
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
            <div className="shrink-0">
              <RoasterAvatar mood="roasting" size={120} />
            </div>
            <div>
              <p className="font-mono text-[10px] sm:text-xs text-muted-foreground tracking-[0.3em] mb-2 sm:mb-4 mt-2 md:mt-6">
                [ MEET ROASTER ]
              </p>
              <h2 className="font-display text-3xl sm:text-5xl leading-tight">
                YOUR <span className="text-primary">ANTI-HYPE</span> AGENT.
              </h2>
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
              with required conditions.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-hairline border border-hairline mt-4">
              {[
                ["3 ROUNDS", "Win · Real · Hit"],
                ["1 VERDICT", "GO or NO-GO"],
                ["0 VIBES", "Evidence only"],
              ].map(([t, d]) => (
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
              ["04", "GET THE VERDICT", "GO / NO-GO with conditions. Share or save."],
            ].map(([n, t, d]) => (
              <div key={n} className="bg-background p-5">
                <p className="font-mono text-[10px] text-muted-foreground tracking-[0.3em]">{n}</p>
                <p className="font-display text-xl sm:text-2xl text-foreground mt-2">{t}</p>
                <p className="font-mono text-xs text-muted-foreground mt-2 leading-relaxed">{d}</p>
              </div>
            ))}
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
          <Link
            to="/auth"
            className="inline-block mt-8 sm:mt-10 font-mono text-sm px-6 sm:px-8 py-3 sm:py-4 bg-primary text-primary-foreground hover:bg-primary/90"
          >
            START YOUR FIRST ROAST →
          </Link>
        </section>
      </main>
      <footer className="border-t border-hairline py-8 text-center font-mono text-xs text-muted-foreground">
        ROASTER.AI © {new Date().getFullYear()} — built to be uncomfortable.
      </footer>
    </div>
  );
}
