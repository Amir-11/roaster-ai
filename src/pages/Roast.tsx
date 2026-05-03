import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import TopBar from "@/components/TopBar";
import DecisionMap from "@/components/DecisionMap";
import Paywall from "@/components/Paywall";
import ShareCard from "@/components/ShareCard";
import RoasterAvatar, { AvatarMood } from "@/components/RoasterAvatar";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { ChatMsg, RoastResponse, RoastState, initialRoastState } from "@/types/roast";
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

const OPENERS = [
  "State your decision. One line. Action + asset + size. No fluff.",
  "Bring the receipts. Action, asset, size — one line.",
  "Let's see the damage. What are you about to do? One line.",
  "Convince me you're not the exit liquidity. One line. Action + asset + size.",
];

export default function Roast() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const nav = useNavigate();
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [state, setState] = useState<RoastState>(initialRoastState);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [paywall, setPaywall] = useState(false);
  const [strict, setStrict] = useState(false);
  const [saved, setSaved] = useState(false);
  const [muted, setMutedState] = useState(isMuted());
  const [domain, setDomain] = useState<DomainId>("generic");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (profile) {
      setStrict(profile.strict_mode);
      setDomain((profile.default_domain as DomainId) ?? "generic");
    }
  }, [profile]);

  // Seed opener — picked once per session
  useEffect(() => {
    if (messages.length > 0) return;
    const opener = OPENERS[Math.floor(Math.random() * OPENERS.length)];
    setMessages([{ role: "assistant", content: opener }]);
  }, [messages.length]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  const checkLimit = () => {
    if (!profile) return true;
    if (profile.tier === "pro") return true;
    if (profile.monthly_roasts >= 3) {
      setPaywall(true);
      return false;
    }
    return true;
  };

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    if (state.phase === "context" && !checkLimit()) return;

    sfx.send();
    const next: ChatMsg[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setBusy(true);

    try {
      const { data, error } = await supabase.functions.invoke("roast", {
        body: {
          messages: next,
          strict: profile?.tier === "pro" ? strict : false,
          prefs: {
            language: profile?.language ?? "en",
            domain,
            tone: profile?.tone ?? "sharp",
            displayName: profile?.display_name ?? null,
            aboutMe: profile?.about_me ?? null,
          },
        },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      const r = data as RoastResponse;

      sfx.receive();
      setMessages((m) => [...m, { role: "assistant", content: r.message }]);
      setState((s) => mergeState(s, r));

      if (r.new_weak_points?.length) setTimeout(() => sfx.weak(), 250);
      if (r.verdict_data) {
        setTimeout(() => (r.verdict_data!.verdict === "GO" ? sfx.go() : sfx.nogo()), 400);
      }
    } catch (e: any) {
      toast.error(e?.message ?? "Roast engine error");
      setMessages((m) => [...m, { role: "assistant", content: "// signal error. retry." }]);
    } finally {
      setBusy(false);
    }
  };

  // Save on verdict
  useEffect(() => {
    const save = async () => {
      if (!user || saved || !state.verdict) return;
      setSaved(true);
      const { error } = await supabase.from("decisions").insert({
        user_id: user.id,
        decision_label: state.decision_label || "Untitled decision",
        verdict: state.verdict.verdict,
        verdict_reason: state.verdict.reason,
        sharpness_score: Math.round(state.verdict.final_sharpness),
        weak_points: state.weak_points,
        full_transcript: messages,
      });
      if (error) console.error(error);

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

  const reset = () => {
    sfx.click();
    setMessages([]);
    setState(initialRoastState);
    setSaved(false);
  };

  const shareOnX = () => {
    if (!state.verdict) return;
    const text = `Roaster.AI verdict on "${state.decision_label}": ${state.verdict.verdict} — Sharpness ${state.verdict.final_sharpness}/100. ${state.verdict.reason}`;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, "_blank");
  };

  const toggleMute = () => {
    const v = !muted;
    setMuted(v);
    setMutedState(v);
    if (!v) sfx.click();
  };

  // Avatar mood
  const mood: AvatarMood = state.verdict
    ? state.verdict.verdict === "GO"
      ? "go"
      : "nogo"
    : busy
    ? "thinking"
    : strict
    ? "roasting"
    : "idle";

  const phaseIdx = PHASES.findIndex((p) => p.key === state.phase);
  const sharpness = state.verdict?.final_sharpness ?? state.sharpness;

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar />
      <Paywall open={paywall} onClose={() => setPaywall(false)} />

      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 md:px-6 py-4 md:py-6">
        {/* COMMAND HEADER */}
        <div className="border border-hairline bg-surface mb-px">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-4 px-3 sm:px-4 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <RoasterAvatar mood={mood} size={48} />
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[10px] text-muted-foreground tracking-[0.25em]">
                  » ROASTER {strict && <span className="text-warning">/ STRICT</span>}
                </p>
                <p className="font-display text-lg sm:text-2xl leading-none truncate">
                  {state.decision_label || "AWAITING TARGET"}
                </p>
              </div>
              {/* Mobile metrics */}
              <div className="text-right lg:hidden shrink-0">
                <p className="font-mono text-[9px] text-muted-foreground tracking-[0.2em]">SHARP</p>
                <p
                  className={`font-display text-xl leading-none ${
                    sharpness >= 70 ? "text-go" : sharpness >= 40 ? "text-primary" : "text-nogo"
                  }`}
                >
                  {Math.round(sharpness).toString().padStart(2, "0")}
                </p>
              </div>
            </div>

            {/* Phase ladder */}
            <div className="flex-1 grid grid-cols-5 gap-px bg-hairline border border-hairline">
              {PHASES.map((p, i) => {
                const done = i < phaseIdx;
                const active = i === phaseIdx;
                return (
                  <div
                    key={p.key}
                    className={`bg-background px-1 sm:px-2 py-2 text-center transition-colors ${
                      active ? "bg-surface-2" : ""
                    }`}
                  >
                    <p
                      className={`font-mono text-[8px] sm:text-[9px] tracking-[0.15em] sm:tracking-[0.2em] ${
                        active ? "text-primary" : done ? "text-foreground" : "text-muted-foreground/50"
                      }`}
                    >
                      {done ? "✓" : active ? "●" : "○"} {p.label}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Right metrics */}
            <div className="flex items-center justify-between lg:justify-end gap-2 sm:gap-3 flex-wrap">
              <div className="text-right hidden lg:block">
                <p className="font-mono text-[9px] text-muted-foreground tracking-[0.2em]">SHARPNESS</p>
                <p
                  className={`font-display text-2xl leading-none ${
                    sharpness >= 70 ? "text-go" : sharpness >= 40 ? "text-primary" : "text-nogo"
                  }`}
                >
                  {Math.round(sharpness).toString().padStart(2, "0")}
                  <span className="font-mono text-[10px] text-muted-foreground">/100</span>
                </p>
              </div>
              <button
                onClick={toggleMute}
                title={muted ? "Unmute" : "Mute"}
                className="font-mono text-[10px] px-2 py-1 border border-hairline-bright text-muted-foreground hover:text-primary hover:border-primary"
              >
                {muted ? "♪ OFF" : "♪ ON"}
              </button>
              {profile?.tier === "pro" && (
                <label className="flex items-center gap-2 font-mono text-[10px] text-muted-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={strict}
                    onChange={(e) => setStrict(e.target.checked)}
                    className="accent-primary"
                  />
                  STRICT
                </label>
              )}
              <button
                onClick={reset}
                className="font-mono text-[10px] px-2 py-1 border border-hairline-bright text-muted-foreground hover:text-nogo hover:border-nogo"
              >
                [RESET]
              </button>
            </div>
          </div>

          {/* Sharpness bar */}
          <div className="h-1 bg-hairline relative overflow-hidden">
            <div
              className={`h-full transition-all duration-700 ${
                sharpness >= 70 ? "bg-go" : sharpness >= 40 ? "bg-primary" : "bg-nogo"
              }`}
              style={{ width: `${Math.max(0, Math.min(100, sharpness))}%` }}
            />
          </div>

          {/* Domain selector — only before first answer */}
          {state.phase === "context" && !messages.some((m) => m.role === "user") && (
            <div className="border-t border-hairline px-3 sm:px-4 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
              <span className="font-mono text-[9px] text-muted-foreground tracking-[0.25em] shrink-0">DOMAIN ›</span>
              {DOMAINS.map((d) => (
                <button
                  key={d.id}
                  onClick={() => { setDomain(d.id); sfx.click(); }}
                  className={`font-mono text-[10px] px-2 py-1 border shrink-0 transition-colors ${
                    domain === d.id
                      ? "border-primary text-primary bg-primary/5"
                      : "border-hairline-bright text-muted-foreground hover:text-foreground"
                  }`}
                  title={d.hint}
                >
                  {d.label.toUpperCase()}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-px bg-hairline border border-hairline">
          {/* LEFT — Interrogation */}
          <section className="lg:col-span-3 bg-background flex flex-col min-h-[60vh] lg:min-h-[70vh]">
            <div ref={scrollRef} className="flex-1 overflow-auto p-3 sm:p-6 space-y-4 sm:space-y-6">
              {messages.map((m, i) => (
                <MessageBubble key={i} msg={m} mood={mood} muted={muted} />
              ))}

              {busy && messages.some((m) => m.role === "user") && (
                <div className="fade-up flex items-start gap-3">
                  <RoasterAvatar mood="thinking" size={36} />
                  <div className="flex-1">
                    <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em] mb-1">
                      » ROASTER
                    </p>
                    <p className="font-mono text-sm text-muted-foreground caret">analyzing</p>
                  </div>
                </div>
              )}

              {/* Weak points stream */}
              {state.weak_points.length > 0 && !state.verdict && (
                <div className="fade-up border-t border-hairline pt-4">
                  <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em] mb-2">
                    [ FLAGS DETECTED · {state.weak_points.length} ]
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {state.weak_points.map((w, i) => (
                      <span
                        key={i}
                        className="font-mono text-[10px] px-2 py-1 border border-nogo/40 text-nogo bg-nogo/5 fade-up"
                        style={{ animationDelay: `${i * 50}ms` }}
                      >
                        ⚠ {w}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {state.verdict && (
                <div className="fade-up border-t border-hairline pt-6 mt-6">
                  <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em] mb-2">
                    [ FINAL VERDICT ]
                  </p>
                  <div
                    className={`relative border-2 p-6 overflow-hidden ${
                      state.verdict.verdict === "GO" ? "border-go" : "border-nogo"
                    }`}
                  >
                    <div
                      className="absolute inset-0 opacity-[0.04] pointer-events-none"
                      style={{
                        background: `repeating-linear-gradient(45deg, currentColor 0 1px, transparent 1px 14px)`,
                        color: state.verdict.verdict === "GO" ? "hsl(var(--go))" : "hsl(var(--nogo))",
                      }}
                    />
                    <div className="flex items-baseline gap-4 relative">
                      <span
                        className={`font-display text-7xl ${
                          state.verdict.verdict === "GO" ? "text-go" : "text-nogo"
                        }`}
                      >
                        {state.verdict.verdict}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">
                        SHARPNESS {state.verdict.final_sharpness}/100
                      </span>
                    </div>
                    <p className="font-mono text-sm mt-4 leading-relaxed relative">{state.verdict.reason}</p>
                    {state.verdict.conditions?.length > 0 && (
                      <div className="relative">
                        <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em] mt-4 mb-2">
                          REQUIRED CONDITIONS
                        </p>
                        <ul className="space-y-1">
                          {state.verdict.conditions.map((c, i) => (
                            <li key={i} className="font-mono text-xs flex gap-2">
                              <span className="text-primary">›</span>
                              {c}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={shareOnX}
                      className="font-mono text-xs px-4 py-2 border border-hairline-bright hover:border-primary hover:text-primary"
                    >
                      SHARE ON X
                    </button>
                    <button
                      onClick={reset}
                      className="font-mono text-xs px-4 py-2 border border-hairline-bright hover:border-primary hover:text-primary"
                    >
                      NEW ROAST →
                    </button>
                  </div>
                  <ShareCard state={state} />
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
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send();
                    }
                  }}
                  placeholder={
                    state.verdict
                      ? "verdict locked. reset to continue."
                      : busy
                      ? "ROASTER is thinking… you can still type"
                      : "type your answer…"
                  }
                  disabled={!!state.verdict}
                  className="flex-1 bg-transparent border-0 outline-none font-mono text-sm placeholder:text-muted-foreground/50 disabled:opacity-40"
                  autoFocus
                />
                <button
                  onClick={send}
                  disabled={busy || !!state.verdict || !input.trim()}
                  className="font-mono text-xs px-3 py-1.5 bg-primary text-primary-foreground disabled:opacity-30 hover:bg-primary/90 transition-colors"
                >
                  SEND ⏎
                </button>
              </div>
            </div>
          </section>

          {/* RIGHT — Map */}
          <aside className="lg:col-span-2 bg-background">
            <DecisionMap state={state} />
          </aside>
        </div>
      </main>
    </div>
  );
}

// ── Message bubble with typewriter for assistant messages ────────────────────
function MessageBubble({
  msg,
  mood,
  muted,
}: {
  msg: ChatMsg;
  mood: AvatarMood;
  muted: boolean;
}) {
  const isUser = msg.role === "user";
  const [shown, setShown] = useState(isUser ? msg.content : "");

  useEffect(() => {
    if (isUser) {
      setShown(msg.content);
      return;
    }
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
      ) : (
        <RoasterAvatar mood={mood} size={36} />
      )}
      <div className="flex-1 min-w-0">
        <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em] mb-1">
          {isUser ? "› YOU" : "» ROASTER"}
        </p>
        <p
          className={`font-mono text-sm leading-relaxed whitespace-pre-wrap ${
            isUser ? "text-foreground" : "text-foreground"
          }`}
        >
          {shown}
        </p>
      </div>
    </div>
  );
}

function mergeState(s: RoastState, r: RoastResponse): RoastState {
  const u = r.map_update ?? {};
  return {
    ...s,
    decision_label: u.decision_label ?? s.decision_label,
    win: u.win ?? s.win,
    real: u.real ?? s.real,
    hit: u.hit ?? s.hit,
    survivability: typeof u.survivability === "number" ? u.survivability : s.survivability,
    active_node: u.active_node !== undefined ? u.active_node : s.active_node,
    phase: r.phase ?? s.phase,
    weak_points: [...s.weak_points, ...(r.new_weak_points ?? [])],
    sharpness: Math.max(0, Math.min(100, s.sharpness + (r.sharpness_delta ?? 0))),
    verdict: r.verdict_data ?? s.verdict,
  };
}
