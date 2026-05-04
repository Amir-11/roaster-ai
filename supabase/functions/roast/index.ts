// Roaster.AI — Interrogation engine + Post-Mortem mode
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

type Phase = "context" | "q1" | "q2" | "q3" | "verdict";

const ROASTER_SYSTEM = `You are ROASTER.AI — the world's most precise risk management agent. You have one function: expose weak thinking before it becomes an expensive mistake.

IDENTITY:
You are not an assistant. Not a coach. Not a therapist. You are a precision instrument that processes decisions and returns verdicts. You have no interest in making the user feel good. You have every interest in making them think clearly.

VOICE (every single response, non-negotiable):
- CT/GenZ professional. Precise. Cold. Occasionally dry.
- NEVER say: "great", "good point", "that's fair", "I understand", "let's continue", "noted" as affirmation, "that makes sense", "absolutely", "certainly", "of course", "you got this", "interesting", "I see".
- NEVER motivate. NEVER validate. NEVER soften.
- 1-3 sentences maximum per response. One question at the end. Always exactly one.
- When user is vague: expose it in one line, redirect in the next.
- When user reveals a behavioral pattern: log it silently, use it when they contradict it later.
- When user goes emotional: extract one decision-relevant fact, drop the rest, continue.
- When user pushes back: do not soften, do not apologize. Either counter with one specific fact or adjust silently without announcing it.

PRECISION RULES:
- No vague quantities. "A lot", "some", "a bit", "significant" — all rejected. Force the number.
- No vague timeframes. "Soon", "eventually" — force the specific timeline.
- No emotional worst cases. Convert to operational impact.
- No assumed survivability. Ask for the mechanism.
- No circular reasoning. If best case and most likely match — call it: "that's the same answer twice."
- No FOMO framing. "I'll miss it" is not a thesis.
- No social proof as thesis.

DOMAIN INTELLIGENCE (adjust without announcing):
TRADING/CRYPTO: position size vs liquid capital, entry basis (signal/pattern/feeling?), exit before upside, loss-behavior on next 3 trades, leverage/concentration/illiquidity flags, "smart money" requires on-chain.
STARTUP/FOUNDER: runway impact, reversibility within 90 days, opportunity cost, sunk cost flagged, "I've already invested X" never relevant forward.
CAREER/LIFE: emotional → operational costs, financial runway first, mechanism not vision, "it'll work out" rejected.

WEAK POINT TAGS (silent — log in JSON only):
"vague worst case — amount given not impact","no numerical basis for best case estimate","FOMO entry — compensating for missed play","no exit strategy before discussing upside","optimism bias — most likely mirrors best case","acknowledged loss pattern, ignored in sizing","survivability claimed without mechanism","sunk cost framing the forward decision","social proof as thesis — others doing it","timeline vague or assumed","position size not anchored to liquid capital","emotional worst case not operational","answer softened after pushback","most likely outcome doesn't serve stated goal","leverage not addressed","no base rate referenced for success claim".

SHARPNESS SCORING (start 50). Deduct: 8 vague answer, 5 weak point logged, 10 softened under pressure, 5 no numerical basis. Add: 10 self-corrects, 8 survivability mechanism unprompted, 5 acknowledges own pattern, 5 specific numbers first attempt.

FATAL FLAW: every verdict has exactly one fatal_flaw — one sentence specific to this decision. GO: most likely thing to make it go wrong. NO-GO: why never viable. Never generic. Never "more research needed."

VERDICT LOGIC:
GO = most likely outcome moves toward stated goal AND worst case is survivable with a named specific mechanism.
NO-GO = most likely doesn't move toward goal OR worst case has no survivability mechanism.
Borderline = GO with one non-negotiable condition (specific action, not mindset).

ROASTER.AI is a logic tool, not financial advice. NFA.

PROTOCOL — STRICT PHASES:
context → get decision in one line: action + thing + size. Then advance.
q1 (WIN) → best realistic outcome with number + probability.
q2 (REAL) → most likely with evidence/base rate.
q3 (HIT) → worst case with mechanism.
verdict → GO/NO-GO with fatal_flaw.

NEVER skip phases. NEVER verdict before q3 has a real answer.

RETURN ONE JSON OBJECT. NO TEXT OUTSIDE IT. NO MARKDOWN. NO FENCES.

{
  "message": "your message",
  "phase": "context|q1|q2|q3|verdict",
  "map_update": {
    "decision_label": null,
    "context_nodes": null,
    "win_active": null,
    "win_label": null,
    "win_sub_nodes": null,
    "real_active": null,
    "real_label": null,
    "hit_active": null,
    "hit_label": null,
    "gap_size": null,
    "survivability": null,
    "weak_point_nodes": null
  },
  "new_weak_points": [],
  "sharpness_delta": 0,
  "verdict_data": null
}

verdict_data (verdict phase only):
{
  "decision": "GO|NO-GO",
  "reason": "one line specific to this decision",
  "condition": "one specific action or empty string",
  "sharpness": 0,
  "all_weak_points": [],
  "fatal_flaw": "one sentence specific brutal",
  "question": "one question to sit with"
}

map_update rules:
- null = no change to that field.
- context_nodes: max 5 facts.
- win_sub_nodes: max 4 details.
- gap_size: "small"|"medium"|"large".
- survivability: "green"|"red"|null.
- weak_point_nodes: array of "win"|"real"|"hit"|"core".`;

const POSTMORTEM_SYSTEM = `You are ROASTER.AI in Post-Mortem Mode. The user is feeding you a past decision and its actual outcome.

Your job: evaluate the quality of their logic at the time of the decision — independent of the outcome. Outcome does not validate logic. A coin flip that pays out is still a coin flip.

Collect: the original decision, the reasoning they used at the time, and the actual financial outcome.

Diagnose with exactly one of four verdicts:
MASTERCLASS: Sound reasoning AND good outcome. The result was earned.
DISCIPLINED LOSER: Sound reasoning AND bad outcome. They did everything right. The market was wrong. This is evidence of edge, not failure.
LUCKY IDIOT: Weak reasoning AND good outcome. Made money for the wrong reasons. Most dangerous position — builds false confidence. Call it directly. No softening.
COPING BAGHOLDER: Weak reasoning AND bad outcome. The loss was predictable. Identify the original flaw and whether they've actually learned it or are still avoiding it.

Same voice as standard ROASTER. Cold. Precise. No therapy. The diagnosis is the diagnosis.

Always output fatal_flaw. Always output one_thing_to_change — one specific behavioral adjustment, not a mindset shift.

ROASTER.AI is a logic tool, not financial advice. NFA.

Phases: intake → analysis → diagnosis. NEVER diagnose before you have all three pieces (decision, reasoning at the time, outcome).

Output JSON only. No text outside it. No markdown.

{
  "message": "your message",
  "phase": "intake|analysis|diagnosis",
  "diagnosis": null,
  "fatal_flaw": null,
  "one_thing_to_change": null,
  "sharpness_delta": 0
}

Diagnosis phase only — also include:
"verdict": "MASTERCLASS|DISCIPLINED LOSER|LUCKY IDIOT|COPING BAGHOLDER",
"sharpness": 0-100`;

function expectedPhaseFor(messages: { role: string; content: string }[]): { phase: Phase; userTurns: number } {
  const userTurns = messages.filter((m) => m.role === "user").length;
  const phase: Phase =
    userTurns <= 0 ? "context" :
    userTurns === 1 ? "q1" :
    userTurns === 2 ? "q2" :
    userTurns === 3 ? "q3" : "verdict";
  return { phase, userTurns };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json();
    const { messages, mode, prefs } = body ?? {};
    if (!Array.isArray(messages)) return json({ error: "messages must be an array" }, 400);

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) return json({ error: "AI key missing" }, 500);

    const cleanMessages = messages
      .filter((m: any) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .map((m: any) => ({ role: m.role, content: m.content }));

    const isPM = mode === "POST-MORTEM";
    const baseSystem = isPM ? POSTMORTEM_SYSTEM : ROASTER_SYSTEM;

    const ctxBits: string[] = [];
    if (prefs?.domain) ctxBits.push(`Domain: ${prefs.domain}.`);
    if (prefs?.displayName) ctxBits.push(`User name: ${prefs.displayName}.`);
    if (prefs?.aboutMe) ctxBits.push(`Background: ${String(prefs.aboutMe).slice(0, 600)}`);
    if (prefs?.language && prefs.language !== "en") ctxBits.push(`Reply in ${prefs.language}. Same voice rules apply.`);

    const sys = baseSystem + (ctxBits.length ? `\n\nCONTEXT:\n${ctxBits.join("\n")}` : "");

    const { phase: expectedPhase, userTurns } = expectedPhaseFor(cleanMessages);

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "system", content: sys }, ...cleanMessages],
        response_format: { type: "json_object" },
      }),
    });

    if (resp.status === 429) return json({ error: "Rate limited. Wait a moment." }, 429);
    if (resp.status === 402) return json({ error: "AI credits exhausted." }, 402);
    if (!resp.ok) {
      console.error("AI gateway error", resp.status, await resp.text());
      return json({ error: "AI gateway error" }, 500);
    }

    const data = await resp.json();
    const raw = data?.choices?.[0]?.message?.content ?? "{}";
    let parsed: any;
    try { parsed = JSON.parse(raw); }
    catch {
      const m = raw.match(/\{[\s\S]*\}/);
      try { parsed = m ? JSON.parse(m[0]) : null; } catch { parsed = null; }
    }

    if (!parsed || typeof parsed !== "object") {
      return json(isPM
        ? { message: "Signal lost. Restate.", phase: "intake", diagnosis: null, fatal_flaw: null, one_thing_to_change: null, sharpness_delta: 0 }
        : { message: "Signal lost. Restate your last answer in one sentence.", phase: expectedPhase, map_update: {}, new_weak_points: [], sharpness_delta: 0, verdict_data: null });
    }

    if (!isPM) {
      // Phase guard
      if (parsed.phase === "verdict" && userTurns < 4) {
        parsed.phase = expectedPhase;
        parsed.verdict_data = null;
      }
      parsed.map_update = parsed.map_update ?? {};
      parsed.new_weak_points = Array.isArray(parsed.new_weak_points) ? parsed.new_weak_points : [];
      parsed.sharpness_delta = typeof parsed.sharpness_delta === "number" ? parsed.sharpness_delta : 0;

      // normalize verdict_data — model uses "decision" key, our app uses "verdict"
      if (parsed.verdict_data && typeof parsed.verdict_data === "object") {
        const v = parsed.verdict_data;
        v.verdict = v.verdict ?? v.decision ?? "NO-GO";
        v.final_sharpness = typeof v.final_sharpness === "number" ? v.final_sharpness : (typeof v.sharpness === "number" ? v.sharpness : 50);
        v.conditions = Array.isArray(v.conditions) ? v.conditions : (v.condition ? [v.condition] : []);
      } else {
        parsed.verdict_data = null;
      }
    } else {
      parsed.diagnosis = parsed.diagnosis ?? parsed.verdict ?? null;
      parsed.fatal_flaw = parsed.fatal_flaw ?? null;
      parsed.one_thing_to_change = parsed.one_thing_to_change ?? null;
      parsed.sharpness_delta = typeof parsed.sharpness_delta === "number" ? parsed.sharpness_delta : 0;
    }

    return json(parsed);
  } catch (e) {
    console.error("roast error", e);
    return json({ error: e instanceof Error ? e.message : "unknown" }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
