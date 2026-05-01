import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import TopBar from "@/components/TopBar";
import DecisionMap from "@/components/DecisionMap";
import Paywall from "@/components/Paywall";
import ShareCard from "@/components/ShareCard";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { ChatMsg, RoastResponse, RoastState, initialRoastState } from "@/types/roast";
import { toast } from "sonner";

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
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (profile) setStrict(profile.strict_mode);
  }, [profile]);

  // Kick off opening message — let the AI own turn 0
  useEffect(() => {
    if (messages.length > 0 || busy) return;
    let cancelled = false;
    (async () => {
      setBusy(true);
      try {
        const { data, error } = await supabase.functions.invoke("roast", {
          body: { messages: [], strict: false },
        });
        if (cancelled) return;
        if (error) throw error;
        if ((data as any)?.error) throw new Error((data as any).error);
        const r = data as RoastResponse;
        setMessages([{ role: "assistant", content: r.message }]);
        setState((s) => mergeState(s, r));
      } catch {
        if (!cancelled) {
          setMessages([{
            role: "assistant",
            content: "State your decision. One line. Action + asset + size. No fluff.",
          }]);
        }
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => { cancelled = true; };
  }, [messages.length, busy]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  const checkLimit = () => {
    if (!profile) return true; // anonymous users: no limit for now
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

    const next: ChatMsg[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setBusy(true);

    try {
      const { data, error } = await supabase.functions.invoke("roast", {
        body: { messages: next, strict: profile?.tier === "pro" ? strict : false },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      const r = data as RoastResponse;

      setMessages((m) => [...m, { role: "assistant", content: r.message }]);
      setState((s) => mergeState(s, r));
    } catch (e: any) {
      toast.error(e?.message ?? "Roast engine error");
      setMessages((m) => [...m, { role: "assistant", content: "// signal error. retry." }]);
    } finally {
      setBusy(false);
    }
  };

  // Save decision once verdict lands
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

      // increment counters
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
    setMessages([]);
    setState(initialRoastState);
    setSaved(false);
  };

  const shareOnX = () => {
    if (!state.verdict) return;
    const text = `Roaster.AI verdict on "${state.decision_label}": ${state.verdict.verdict} — Sharpness ${state.verdict.final_sharpness}/100. ${state.verdict.reason}`;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, "_blank");
  };

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar />
      <Paywall open={paywall} onClose={() => setPaywall(false)} />

      <main className="flex-1 max-w-[1400px] w-full mx-auto px-6 py-6 grid grid-cols-1 lg:grid-cols-5 gap-px bg-hairline border border-hairline">
        {/* LEFT — Interrogation 60% */}
        <section className="lg:col-span-3 bg-background flex flex-col min-h-[70vh]">
          <div className="border-b border-hairline px-4 py-3 flex items-center justify-between">
            <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em]">
              [ INTERROGATION / PHASE: <span className="text-primary">{state.phase.toUpperCase()}</span> ]
            </p>
            <div className="flex items-center gap-3">
              {profile?.tier === "pro" && (
                <label className="flex items-center gap-2 font-mono text-[10px] text-muted-foreground cursor-pointer">
                  <input type="checkbox" checked={strict} onChange={(e) => setStrict(e.target.checked)} className="accent-primary" />
                  STRICT
                </label>
              )}
              <button onClick={reset} className="font-mono text-[10px] text-muted-foreground hover:text-nogo tracking-[0.2em]">
                [RESET]
              </button>
            </div>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-auto p-6 space-y-6">
            {messages.map((m, i) => (
              <div key={i} className="fade-up">
                <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em] mb-1">
                  {m.role === "user" ? "› YOU" : "» ROASTER"}
                </p>
                <p className={`font-mono text-sm leading-relaxed whitespace-pre-wrap ${m.role === "user" ? "text-foreground" : "text-foreground"}`}>
                  {m.content}
                </p>
              </div>
            ))}
            {busy && (
              <div className="fade-up">
                <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em] mb-1">» ROASTER</p>
                <p className="font-mono text-sm text-muted-foreground caret">analyzing</p>
              </div>
            )}

            {state.verdict && (
              <div className="fade-up border-t border-hairline pt-6 mt-6">
                <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em] mb-2">[ FINAL VERDICT ]</p>
                <div className={`border-2 p-6 ${state.verdict.verdict === "GO" ? "border-go" : "border-nogo"}`}>
                  <div className="flex items-baseline gap-4">
                    <span className={`font-display text-7xl ${state.verdict.verdict === "GO" ? "text-go" : "text-nogo"}`}>
                      {state.verdict.verdict}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      SHARPNESS {state.verdict.final_sharpness}/100
                    </span>
                  </div>
                  <p className="font-mono text-sm mt-4 leading-relaxed">{state.verdict.reason}</p>
                  {state.verdict.conditions?.length > 0 && (
                    <>
                      <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em] mt-4 mb-2">REQUIRED CONDITIONS</p>
                      <ul className="space-y-1">
                        {state.verdict.conditions.map((c, i) => (
                          <li key={i} className="font-mono text-xs flex gap-2"><span className="text-primary">›</span>{c}</li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
                <div className="flex gap-2 mt-4">
                  <button onClick={shareOnX} className="font-mono text-xs px-4 py-2 border border-hairline-bright hover:border-primary hover:text-primary">
                    SHARE ON X
                  </button>
                  <button onClick={reset} className="font-mono text-xs px-4 py-2 border border-hairline-bright hover:border-primary hover:text-primary">
                    NEW ROAST →
                  </button>
                </div>
                <ShareCard state={state} />
              </div>
            )}
          </div>

          <div className="border-t border-hairline p-3 bg-surface">
            <div className="flex items-center gap-2">
              <span className="font-mono text-primary text-sm">›</span>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                placeholder={state.verdict ? "verdict locked. reset to continue." : busy ? "ROASTER is thinking… you can still type" : "type your answer…"}
                disabled={!!state.verdict}
                className="flex-1 bg-transparent border-0 outline-none font-mono text-sm placeholder:text-muted-foreground/50 disabled:opacity-40"
                autoFocus
              />
              <button
                onClick={send}
                disabled={busy || !!state.verdict || !input.trim()}
                className="font-mono text-xs px-3 py-1.5 bg-primary text-primary-foreground disabled:opacity-30"
              >
                SEND ⏎
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT — Map 40% */}
        <aside className="lg:col-span-2 bg-background">
          <DecisionMap state={state} />
        </aside>
      </main>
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
