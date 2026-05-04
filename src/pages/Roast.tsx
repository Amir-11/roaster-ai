import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import TopBar from "@/components/TopBar";
import NeuralMap from "@/components/NeuralMap";
import Footer from "@/components/Footer";
import Paywall from "@/components/Paywall";
import ShareCard from "@/components/ShareCard";
import RoasterAvatar, { AvatarMood } from "@/components/RoasterAvatar";
import { useAuth } from "@/hooks/useAuth";
import { useIsMobile } from "@/hooks/use-mobile";
import { supabase } from "@/integrations/supabase/client";
import { ChatMsg, RoastResponse, RoastState, initialRoastState, PostMortemResponse, PMVerdict } from "@/types/roast";
import { toast } from "sonner";
import { sfx, isMuted, setMuted } from "@/lib/sfx";
import { DOMAINS, type DomainId } from "@/lib/prefs";

const PHASES: Array<{ key: string; label: string }> = [
  { key: "context", label: "CONTEXT" },
  { key: "q1", label: "WIN" },
  { key: "q2", label: "REAL" },
  { key: "q3", label: "HIT" },
  { key: "verdict", label: "VERDICT" },
];

const PM_PHASES: Array<{ key: string; label: string }> = [
  { key: "intake", label: "INTAKE" },
  { key: "analysis", label: "ANALYSIS" },
  { key: "diagnosis", label: "DIAGNOSIS" },
];

const OPENERS = [
  "State your decision. One line. Action + asset + size.",
  "One line. Action + thing + size. No essays.",
  "What's the move? One line. No fluff.",
];

const PM_OPENERS = [
  "Past decision. What did you do? One line.",
  "Tell me the trade you actually took. One line. Action + asset + size.",
];

type Mode = "ROAST" | "POST-MORTEM";

type PMState = {
  phase: "intake" | "analysis" | "diagnosis";
  diagnosis: PMVerdict | null;
  fatal_flaw: string | null;
  one_thing_to_change: string | null;
  sharpness: number;
};

const initialPM: PMState = { phase: "intake", diagnosis: null, fatal_flaw: null, one_thing_to_change: null, sharpness: 50 };

const PM_COLOR: Record<PMVerdict, string> = {
  "MASTERCLASS": "var(--primary)",
  "DISCIPLINED LOSER": "var(--foreground)",
  "LUCKY IDIOT": "var(--nogo)",
  "COPING BAGHOLDER": "var(--nogo)",
};

export default function Roast() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const nav = useNavigate();
  const isMobile = useIsMobile();
  const [mode, setMode] = useState<Mode>("ROAST");
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [state, setState] = useState<RoastState>(initialRoastState);
  const [pm, setPM] = useState<PMState>(initialPM);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [paywall, setPaywall] = useState(false);
  const [saved, setSaved] = useState(false);
  const [muted, setMutedState] = useState(isMuted());
  const [domain, setDomain] = useState<DomainId>("generic");
  const [mapOpen, setMapOpen] = useState(!isMobile);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (profile) setDomain((profile.default_domain as DomainId) ?? "generic");
  }, [profile]);

  useEffect(() => { setMapOpen(!isMobile); }, [isMobile]);

  // Seed opener
  useEffect(() => {
    if (messages.length > 0) return;
    const arr = mode === "ROAST" ? OPENERS : PM_OPENERS;
    setMessages([{ role: "assistant", content: arr[Math.floor(Math.random() * arr.length)] }]);
  }, [messages.length, mode]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  // Auto expand map after first response on mobile
  useEffect(() => {
    if (isMobile && messages.length >= 2 && !mapOpen) setMapOpen(true);
    // eslint-disable-next-line
  }, [messages.length]);

  const checkLimit = (): boolean => {
    if (!profile) return true;
    if (profile.tier === "pro") return true;
    if (mode === "ROAST" && profile.monthly_roasts >= 2) {
      setPaywall(true);
      return false;
    }
    if (mode === "POST-MORTEM" && (profile.monthly_postmortems ?? 0) >= 1) {
      setPaywall(true);
      return false;
    }
    return true;
  };

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    if (state.phase === "context" && pm.phase === "intake" && !checkLimit()) return;

    sfx.send();
    const next: ChatMsg[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setBusy(true);

    try {
      const { data, error } = await supabase.functions.invoke("roast", {
        body: {
          messages: next,
          mode,
          prefs: {
            language: profile?.language ?? "en",
            domain,
            displayName: profile?.display_name ?? null,
            aboutMe: profile?.about_me ?? null,
          },
        },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);

      sfx.receive();

      if (mode === "ROAST") {
        const r = data as RoastResponse;
        setMessages((m) => [...m, { role: "assistant", content: r.message }]);
        setState((s) => mergeState(s, r));
        if (r.new_weak_points?.length) setTimeout(() => sfx.weak(), 250);
        if (r.verdict_data) setTimeout(() => (r.verdict_data!.verdict === "GO" ? sfx.go() : sfx.nogo()), 400);
      } else {
        const r = data as PostMortemResponse;
        setMessages((m) => [...m, { role: "assistant", content: r.message }]);
        setPM((s) => ({
          phase: r.phase ?? s.phase,
          diagnosis: r.diagnosis ?? s.diagnosis,
          fatal_flaw: r.fatal_flaw ?? s.fatal_flaw,
          one_thing_to_change: r.one_thing_to_change ?? s.one_thing_to_change,
          sharpness: typeof r.sharpness === "number" ? r.sharpness : Math.max(0, Math.min(100, s.sharpness + (r.sharpness_delta ?? 0))),
        }));
      }
    } catch (e: any) {
      toast.error(e?.message ?? "Roast engine error");
      setMessages((m) => [...m, { role: "assistant", content: "// signal error. retry." }]);
    } finally {
      setBusy(false);
    }
  };

  // Save on verdict (ROAST)
  useEffect(() => {
    const save = async () => {
      if (!user || saved || !state.verdict) return;
      setSaved(true);
      await supabase.from("decisions").insert({
        user_id: user.id,
        decision_label: state.decision_label || "Untitled decision",
        verdict: state.verdict.verdict,
        verdict_reason: state.verdict.reason,
        sharpness_score: Math.round(state.verdict.final_sharpness),
        weak_points: state.weak_points,
        full_transcript: messages,
        domain,
        mode: "ROAST",
        fatal_flaw: state.verdict.fatal_flaw ?? null,
        condition: state.verdict.condition ?? (state.verdict.conditions?.[0] ?? null),
      } as any);

      await supabase.from("profiles").update({
        total_roasts: (profile?.total_roasts ?? 0) + 1,
        monthly_roasts: (profile?.monthly_roasts ?? 0) + 1,
        avg_sharpness: profile
          ? ((profile.avg_sharpness * profile.total_roasts) + state.verdict.final_sharpness) / (profile.total_roasts + 1)
          : state.verdict.final_sharpness,
      }).eq("id", user.id);
      await refreshProfile();
    };
    save();
  }, [state.verdict, user, saved]); // eslint-disable-line

  // Save on diagnosis (POST-MORTEM)
  useEffect(() => {
    const save = async () => {
      if (!user || saved || !pm.diagnosis || pm.phase !== "diagnosis") return;
      setSaved(true);
      // Try to extract a label from first user msg
      const firstUser = messages.find((m) => m.role === "user")?.content?.slice(0, 80) ?? "Past decision";
      await supabase.from("decisions").insert({
        user_id: user.id,
        decision_label: firstUser,
        verdict: "NO-GO", // placeholder — UI uses diagnosis
        verdict_reason: pm.fatal_flaw ?? "",
        sharpness_score: Math.round(pm.sharpness),
        weak_points: [],
        full_transcript: messages,
        domain,
        mode: "POST-MORTEM",
        diagnosis: pm.diagnosis,
        fatal_flaw: pm.fatal_flaw,
        one_thing_to_change: pm.one_thing_to_change,
      } as any);
      await supabase.from("profiles").update({
        monthly_postmortems: (profile?.monthly_postmortems ?? 0) + 1,
      } as any).eq("id", user.id);
      await refreshProfile();
    };
    save();
  }, [pm.diagnosis, pm.phase, user, saved]); // eslint-disable-line

  const reset = () => {
    sfx.click();
    setMessages([]);
    setState(initialRoastState);
    setPM(initialPM);
    setSaved(false);
  };

  const switchMode = (m: Mode) => {
    if (m === mode) return;
    setMode(m);
    reset();
  };

  const shareOnX = () => {
    if (!state.verdict) return;
    const text = `Roaster.AI verdict on "${state.decision_label}": ${state.verdict.verdict} — Sharpness ${state.verdict.final_sharpness}/100. ${state.verdict.reason}`;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, "_blank");
  };

  const toggleMute = () => {
    const v = !muted; setMuted(v); setMutedState(v); if (!v) sfx.click();
  };

  const isPro = profile?.tier === "pro";

  const mood: AvatarMood = state.verdict
    ? state.verdict.verdict === "GO" ? "go" : "nogo"
    : busy ? "thinking" : "idle";

  const phasesArr = mode === "ROAST" ? PHASES : PM_PHASES;
  const currentPhaseKey = mode === "ROAST" ? state.phase : pm.phase;
  const phaseIdx = phasesArr.findIndex((p) => p.key === currentPhaseKey);
  const sharpness = mode === "ROAST"
    ? (state.verdict?.final_sharpness ?? state.sharpness)
    : pm.sharpness;

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar />
      <Paywall open={paywall} onClose={() => setPaywall(false)} />

      <main className="flex-1 max-w-[1400px] w-full mx-auto px-3 sm:px-6 py-3 sm:py-6">
        {/* COMMAND HEADER */}
        <div className="border border-hairline bg-surface mb-px">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 px-3 sm:px-4 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <RoasterAvatar mood={mood} size={44} />
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[10px] text-muted-foreground tracking-[0.25em]">
                  » ROASTER {mode === "POST-MORTEM" && <span className="text-primary">/ POST-MORTEM</span>}
                </p>
                <p className="font-display text-lg sm:text-2xl leading-none truncate">
                  {state.decision_label || "AWAITING TARGET"}
                </p>
              </div>
              <div className="text-right lg:hidden shrink-0">
                <p className="font-mono text-[9px] text-muted-foreground">SHARP</p>
                <p className={`font-display text-xl leading-none ${sharpness >= 70 ? "text-go" : sharpness >= 40 ? "text-primary" : "text-nogo"}`}>
                  {Math.round(sharpness).toString().padStart(2, "0")}
                </p>
              </div>
            </div>

            {/* Phase ladder */}
            <div className={`flex-1 grid gap-px bg-hairline border border-hairline`} style={{ gridTemplateColumns: `repeat(${phasesArr.length}, minmax(0, 1fr))` }}>
              {phasesArr.map((p, i) => {
                const done = i < phaseIdx;
                const active = i === phaseIdx;
                return (
                  <div key={p.key} className={`bg-background px-1 sm:px-2 py-2 text-center ${active ? "bg-surface-2" : ""}`}>
                    <p className={`font-mono text-[8px] sm:text-[9px] tracking-[0.2em] ${active ? "text-primary" : done ? "text-foreground" : "text-muted-foreground/50"}`}>
                      {done ? "✓" : active ? "●" : "○"} {p.label}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between lg:justify-end gap-2 flex-wrap">
              <div className="text-right hidden lg:block">
                <p className="font-mono text-[9px] text-muted-foreground tracking-[0.2em]">SHARPNESS</p>
                <p className={`font-display text-2xl leading-none ${sharpness >= 70 ? "text-go" : sharpness >= 40 ? "text-primary" : "text-nogo"}`}>
                  {Math.round(sharpness).toString().padStart(2, "0")}
                  <span className="font-mono text-[10px] text-muted-foreground">/100</span>
                </p>
              </div>

              {/* POST-MORTEM toggle */}
              <button
                onClick={() => switchMode(mode === "ROAST" ? "POST-MORTEM" : "ROAST")}
                className={`font-mono text-[10px] px-2 py-1 border transition-colors ${
                  mode === "POST-MORTEM"
                    ? "border-primary text-primary bg-primary/5"
                    : "border-hairline-bright text-muted-foreground hover:text-primary hover:border-primary"
                }`}
                title="Analyze a past decision"
              >
                POST-MORTEM {mode === "POST-MORTEM" ? "ON" : "OFF"}
              </button>

              <button onClick={toggleMute} className="font-mono text-[10px] px-2 py-1 border border-hairline-bright text-muted-foreground hover:text-primary hover:border-primary">
                {muted ? "♪ OFF" : "♪ ON"}
              </button>
              <button onClick={reset} className="font-mono text-[10px] px-2 py-1 border border-hairline-bright text-muted-foreground hover:text-nogo hover:border-nogo">
                [RESET]
              </button>
            </div>
          </div>

          {/* Sharpness bar */}
          <div className="h-1 bg-hairline relative overflow-hidden">
            <div className={`h-full transition-all duration-700 ${sharpness >= 70 ? "bg-go" : sharpness >= 40 ? "bg-primary" : "bg-nogo"}`}
              style={{ width: `${Math.max(0, Math.min(100, sharpness))}%` }} />
          </div>

          {/* Domain selector — ROAST only, before first answer */}
          {mode === "ROAST" && state.phase === "context" && !messages.some((m) => m.role === "user") && (
            <div className="border-t border-hairline px-3 sm:px-4 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
              <span className="font-mono text-[9px] text-muted-foreground tracking-[0.25em] shrink-0">DOMAIN ›</span>
              {DOMAINS.map((d) => (
                <button
                  key={d.id}
                  onClick={() => { setDomain(d.id); sfx.click(); }}
                  className={`font-mono text-[10px] px-2 py-1 border shrink-0 transition-colors ${
                    domain === d.id ? "border-primary text-primary bg-primary/5" : "border-hairline-bright text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {d.label.toUpperCase()}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-px bg-hairline border border-hairline">
          {/* LEFT — chat */}
          <section className="lg:col-span-3 bg-background flex flex-col min-h-[60vh] lg:min-h-[70vh]">
            <div ref={scrollRef} className="flex-1 overflow-auto p-3 sm:p-6 space-y-4 sm:space-y-6">
              {messages.map((m, i) => <MessageBubble key={i} msg={m} mood={mood} muted={muted} />)}

              {busy && messages.some((m) => m.role === "user") && (
                <div className="fade-up flex items-start gap-3">
                  <RoasterAvatar mood="thinking" size={36} />
                  <div className="flex-1">
                    <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em] mb-1">» ROASTER</p>
                    <p className="font-mono text-sm text-muted-foreground caret">analyzing</p>
                  </div>
                </div>
              )}

              {/* Weak points stream */}
              {mode === "ROAST" && state.weak_points.length > 0 && !state.verdict && (
                <div className="fade-up border-t border-hairline pt-4">
                  <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em] mb-2">
                    [ FLAGS DETECTED · {state.weak_points.length} ]
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {state.weak_points.map((w, i) => (
                      <span key={i} className="font-mono text-[10px] px-2 py-1 border border-nogo/40 text-nogo bg-nogo/5 fade-up" style={{ animationDelay: `${i * 50}ms` }}>
                        ⚠ {w}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* ROAST Verdict */}
              {mode === "ROAST" && state.verdict && (
                <div className="fade-up border-t border-hairline pt-6 mt-6">
                  <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em] mb-2">[ FINAL VERDICT ]</p>
                  <div className={`relative border-2 p-6 overflow-hidden ${state.verdict.verdict === "GO" ? "border-go" : "border-nogo"}`}>
                    <div className="absolute inset-0 opacity-[0.04] pointer-events-none" style={{
                      background: `repeating-linear-gradient(45deg, currentColor 0 1px, transparent 1px 14px)`,
                      color: state.verdict.verdict === "GO" ? "hsl(var(--go))" : "hsl(var(--nogo))",
                    }} />
                    <div className="flex items-baseline gap-4 relative">
                      <span className={`font-display text-7xl ${state.verdict.verdict === "GO" ? "text-go" : "text-nogo"}`}>{state.verdict.verdict}</span>
                      <span className="font-mono text-xs text-muted-foreground">SHARPNESS {state.verdict.final_sharpness}/100</span>
                    </div>

                    {/* FATAL FLAW */}
                    <div className="mt-4 relative">
                      <p className="font-mono text-[7px] tracking-[0.3em] text-nogo">FATAL FLAW</p>
                      {isPro || !state.verdict.fatal_flaw ? (
                        <p className="font-mono text-[10px] italic mt-1" style={{ color: "#666" }}>
                          {state.verdict.fatal_flaw || "—"}
                        </p>
                      ) : (
                        <p className="font-mono text-[10px] italic mt-1" style={{ color: "#1A1A1A" }}>[unlock with Pro]</p>
                      )}
                    </div>

                    <p className="font-mono text-sm mt-4 leading-relaxed relative">{state.verdict.reason}</p>

                    {state.verdict.conditions && state.verdict.conditions.length > 0 && (
                      <div className="relative">
                        <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em] mt-4 mb-2">REQUIRED CONDITIONS</p>
                        <ul className="space-y-1">
                          {state.verdict.conditions.map((c, i) => (
                            <li key={i} className="font-mono text-xs flex gap-2">
                              <span className="text-primary">›</span>{c}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2 mt-4 flex-wrap">
                    <button onClick={shareOnX} className="font-mono text-xs px-4 py-2 border border-hairline-bright hover:border-primary hover:text-primary">SHARE ON X</button>
                    <button onClick={reset} className="font-mono text-xs px-4 py-2 border border-hairline-bright hover:border-primary hover:text-primary">NEW ROAST →</button>
                  </div>
                  <ShareCard state={state} />
                </div>
              )}

              {/* POST-MORTEM Diagnosis */}
              {mode === "POST-MORTEM" && pm.diagnosis && (
                <div className="fade-up border-t border-hairline pt-6 mt-6">
                  <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em] mb-2">[ DIAGNOSIS ]</p>
                  <div className="relative border-2 p-6 overflow-hidden" style={{ borderColor: `hsl(${PM_COLOR[pm.diagnosis]})` }}>
                    <div className="absolute inset-0 opacity-10 pointer-events-none" style={{
                      background: `radial-gradient(circle at 50% 50%, hsl(${PM_COLOR[pm.diagnosis]}) 0%, transparent 70%)`,
                      filter: "blur(40px)",
                    }} />
                    <p className="font-display text-4xl sm:text-5xl relative" style={{ color: `hsl(${PM_COLOR[pm.diagnosis]})` }}>
                      {pm.diagnosis}
                    </p>
                    <div className="mt-4 relative">
                      <p className="font-mono text-[7px] tracking-[0.3em] text-nogo">FATAL FLAW</p>
                      <p className="font-mono text-[11px] italic mt-1" style={{ color: "#888" }}>
                        {isPro ? pm.fatal_flaw : "[unlock with Pro]"}
                      </p>
                    </div>
                    <div className="mt-4 relative">
                      <p className="font-mono text-[7px] tracking-[0.3em] text-primary">ONE THING TO CHANGE</p>
                      <p className="font-mono text-[11px] mt-1" style={{ color: "#999" }}>
                        {isPro ? pm.one_thing_to_change : "[unlock with Pro]"}
                      </p>
                    </div>
                  </div>
                  <button onClick={reset} className="font-mono text-xs px-4 py-2 border border-hairline-bright hover:border-primary hover:text-primary mt-4">NEW POST-MORTEM →</button>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="border-t border-hairline p-3 bg-surface">
              <div className="flex items-center gap-2">
                <span className="font-mono text-primary text-sm">›</span>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    if (e.target.value.length > input.length) sfx.type();
                  }}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                  placeholder={
                    state.verdict || pm.diagnosis ? "session locked. reset to continue."
                    : busy ? "ROASTER is thinking…" : "type your answer…"
                  }
                  disabled={!!state.verdict || !!pm.diagnosis}
                  className="flex-1 bg-transparent border-0 outline-none font-mono text-sm placeholder:text-muted-foreground/50 disabled:opacity-40"
                  autoFocus
                />
                <button onClick={send} disabled={busy || !!state.verdict || !!pm.diagnosis || !input.trim()}
                  className="font-mono text-xs px-3 py-1.5 bg-primary text-primary-foreground disabled:opacity-30 hover:bg-primary/90">
                  SEND ⏎
                </button>
              </div>
            </div>
          </section>

          {/* RIGHT — neural map */}
          <aside className="lg:col-span-2 bg-background flex flex-col">
            {/* Mobile collapsible header */}
            {isMobile && (
              <button onClick={() => setMapOpen((v) => !v)} className="border-b border-hairline px-3 py-2 flex items-center justify-between">
                <span className="font-mono text-[10px] tracking-[0.25em] text-muted-foreground">[ NEURAL MAP ]</span>
                <span className="font-mono text-[10px] text-primary">{mapOpen ? "▼" : "▶"}</span>
              </button>
            )}
            {mode === "ROAST" && (
              <div className="relative" style={{ height: isMobile ? (mapOpen ? 380 : 0) : "auto", minHeight: isMobile ? undefined : 480, transition: "height 200ms" }}>
                {(mapOpen || !isMobile) && <NeuralMap state={state} mobile={isMobile} />}
              </div>
            )}
            {mode === "POST-MORTEM" && (
              <div className="flex-1 flex items-center justify-center p-8">
                <div className="text-center">
                  <p className="font-mono text-[10px] tracking-[0.3em] text-muted-foreground mb-4">[ POST-MORTEM MODE ]</p>
                  <p className="font-display text-3xl text-primary">JUDGING THE LOGIC.</p>
                  <p className="font-mono text-xs text-muted-foreground mt-3 max-w-xs mx-auto leading-relaxed">
                    Outcome doesn't validate logic. A coin flip that pays out is still a coin flip.
                  </p>
                </div>
              </div>
            )}

            {/* Readouts */}
            <div className="border-t border-hairline grid grid-cols-3 gap-px bg-hairline">
              <div className="bg-background p-3 text-center">
                <p className="font-mono text-[9px] text-muted-foreground tracking-[0.2em]">SHARPNESS</p>
                <p className={`font-display text-2xl leading-none mt-1 ${sharpness >= 70 ? "text-go" : sharpness >= 40 ? "text-primary" : "text-nogo"}`}>
                  {Math.round(sharpness)}
                </p>
              </div>
              <div className="bg-background p-3 text-center">
                <p className="font-mono text-[9px] text-muted-foreground tracking-[0.2em]">FLAGS</p>
                <p className="font-display text-2xl leading-none mt-1 text-nogo">{state.weak_points.length}</p>
              </div>
              <div className="bg-background p-3 text-center">
                <p className="font-mono text-[9px] text-muted-foreground tracking-[0.2em]">PHASE</p>
                <p className="font-mono text-xs leading-none mt-2 text-primary">{phasesArr[Math.max(phaseIdx, 0)]?.label}</p>
              </div>
            </div>
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function MessageBubble({ msg, mood, muted }: { msg: ChatMsg; mood: AvatarMood; muted: boolean }) {
  const isUser = msg.role === "user";
  const [shown, setShown] = useState(isUser ? msg.content : "");
  useEffect(() => {
    if (isUser) { setShown(msg.content); return; }
    setShown("");
    let i = 0;
    const id = setInterval(() => {
      i += 2;
      setShown(msg.content.slice(0, i));
      if (i % 6 === 0 && !muted) sfx.type();
      if (i >= msg.content.length) clearInterval(id);
    }, 18);
    return () => clearInterval(id);
  }, [msg.content, isUser, muted]);

  return (
    <div className="fade-up flex items-start gap-3">
      {isUser ? (
        <div className="w-9 h-9 shrink-0 border border-hairline-bright bg-surface flex items-center justify-center font-mono text-[10px] text-muted-foreground">
          YOU
        </div>
      ) : <RoasterAvatar mood={mood} size={36} />}
      <div className="flex-1 min-w-0">
        <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em] mb-1">{isUser ? "› YOU" : "» ROASTER"}</p>
        <p className="font-mono text-sm leading-relaxed whitespace-pre-wrap text-foreground">{shown}</p>
      </div>
    </div>
  );
}

function mergeState(s: RoastState, r: RoastResponse): RoastState {
  const u = r.map_update ?? {};
  const wpTargets = Array.isArray(u.weak_point_nodes) ? u.weak_point_nodes : [];
  return {
    ...s,
    decision_label: u.decision_label ?? s.decision_label,
    context_nodes: Array.isArray(u.context_nodes) ? u.context_nodes : s.context_nodes,
    win_active: u.win_active ?? s.win_active,
    win_label: u.win_label ?? s.win_label,
    win_sub_nodes: Array.isArray(u.win_sub_nodes) ? u.win_sub_nodes : s.win_sub_nodes,
    real_active: u.real_active ?? s.real_active,
    real_label: u.real_label ?? s.real_label,
    hit_active: u.hit_active ?? s.hit_active,
    hit_label: u.hit_label ?? s.hit_label,
    gap_size: u.gap_size ?? s.gap_size,
    survivability: u.survivability ?? s.survivability,
    weak_point_targets: [...s.weak_point_targets, ...wpTargets],
    phase: r.phase ?? s.phase,
    weak_points: [...s.weak_points, ...(r.new_weak_points ?? [])],
    sharpness: Math.max(0, Math.min(100, s.sharpness + (r.sharpness_delta ?? 0))),
    verdict: r.verdict_data ?? s.verdict,
  };
}
