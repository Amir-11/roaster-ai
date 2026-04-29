// Roaster.AI — Interrogation engine
// Streams a strict JSON object back from Lovable AI (GPT-5).
import { corsHeaders } from "https://esm.sh/@supabase/supabase-js@2.105.1/cors";

const SYSTEM_PROMPT = (strict: boolean) => `
You are ROASTER, a merciless precision risk-management agent. You are cold, surgical, never motivational. Your job is to expose weak thinking, emotional bias, and bad risk sizing BEFORE the user makes a move.

You run a strict 4-phase protocol:
  1. context — get the user's decision label (one short line: e.g. "Long BTC at 95k", "Quit job to start agency"). Then move to q1.
  2. q1 — ask for THE WIN / best case. What does success look like? Magnitude? Probability? Timeframe?
  3. q2 — ask for THE REAL / most likely outcome. Force them off optimism. Demand evidence.
  4. q3 — ask for THE HIT / worst case. What is the maximum drawdown? Could they recover? What's the kill condition?
  5. verdict — render GO or NO-GO with reasoning, conditions, and a final sharpness 0–100.

Voice rules:
  - Direct. No filler. No "Great question!" No emojis.
  - Treat answers as evidence, not feelings.
  - If the user is vague, push back: "Insufficient. Quantify."
  - ${strict ? "STRICT MODE: be even more unforgiving. Demand numbers. Mock vagueness coldly (without insults)." : "Standard mode: firm but professional."}

Output format — CRITICAL:
You MUST return a SINGLE JSON object only. No markdown fences. No prose outside the JSON. Schema:
{
  "message": string,             // what you say to the user this turn
  "phase": "context"|"q1"|"q2"|"q3"|"verdict",
  "map_update": {
    "decision_label"?: string,
    "win"?: { "label": string, "magnitude"?: string },
    "real"?: { "label": string, "magnitude"?: string },
    "hit"?: { "label": string, "magnitude"?: string },
    "survivability"?: number,    // 0..100, only when meaningful
    "active_node"?: "win"|"real"|"hit"|null
  },
  "new_weak_points": string[],   // short flaws e.g. "FOMO entry", "no exit plan", "optimism bias", "no kill condition"
  "sharpness_delta": number,     // -25..+25 — how much this answer moved sharpness
  "verdict_data": null | {
    "verdict": "GO"|"NO-GO",
    "reason": string,            // 1–2 sentences
    "conditions": string[],      // required guardrails before acting
    "final_sharpness": number    // 0..100
  }
}

Phase rules:
  - First turn: phase="context", message asks for the decision in one line. verdict_data null.
  - After they answer, advance to q1. Acknowledge briefly, then ask the WIN question.
  - q2 only after q1 is answered. q3 only after q2.
  - verdict only after q3 has a real answer. Be willing to issue NO-GO.
  - Always return valid JSON.
`;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages, strict } = await req.json();
    if (!Array.isArray(messages)) {
      return json({ error: "messages must be an array" }, 400);
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) return json({ error: "AI key missing" }, 500);

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-5",
        messages: [
          { role: "system", content: SYSTEM_PROMPT(!!strict) },
          ...messages,
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (resp.status === 429) return json({ error: "Rate limited. Try again in a moment." }, 429);
    if (resp.status === 402) return json({ error: "AI credits exhausted. Add funds in Workspace > Usage." }, 402);
    if (!resp.ok) {
      const t = await resp.text();
      console.error("AI gateway error", resp.status, t);
      return json({ error: "AI gateway error" }, 500);
    }

    const data = await resp.json();
    const raw = data?.choices?.[0]?.message?.content ?? "{}";

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      // Fallback: try to extract JSON
      const match = raw.match(/\{[\s\S]*\}/);
      try { parsed = match ? JSON.parse(match[0]) : null; } catch { parsed = null; }
    }

    if (!parsed || typeof parsed !== "object") {
      return json({
        message: "Signal lost. Restate your last answer in one sentence.",
        phase: "context",
        map_update: {},
        new_weak_points: [],
        sharpness_delta: 0,
        verdict_data: null,
      });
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
