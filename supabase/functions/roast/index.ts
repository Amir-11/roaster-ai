// Roaster.AI — Interrogation engine
// Returns a strict JSON object from Lovable AI with phase-locked progression.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

type Phase = "context" | "q1" | "q2" | "q3" | "verdict";
type Tone = "friendly" | "sharp" | "brutal";
type Domain = "trading" | "startup" | "career" | "generic";

const LANG_NAME: Record<string, string> = {
  en: "English",
  fr: "French",
  es: "Spanish",
  ar: "Arabic",
};

const DOMAIN_FRAMING: Record<Domain, { label: string; q1: string; q2: string; q3: string }> = {
  trading: {
    label: "a trade / investment",
    q1: "Best realistic outcome — target price/return AND a probability 0–100.",
    q2: "Most likely outcome based on actual evidence — base rate, similar setups, real data.",
    q3: "Worst case — max drawdown in $ or %, recovery time, and the price/event that forces you out.",
  },
  startup: {
    label: "a startup / founder decision",
    q1: "Best realistic outcome — what success looks like in numbers (revenue, users, runway, valuation) and how likely.",
    q2: "Most likely outcome — what usually happens to similar moves at your stage. Use evidence, not vibes.",
    q3: "Worst case — what breaks, who you lose, how much runway/credibility, and the signal that tells you to stop.",
  },
  career: {
    label: "a career / life decision",
    q1: "Best realistic outcome — concrete win (money, role, freedom, time) and how likely on a 0–100 scale.",
    q2: "Most likely outcome — what actually happens for people in your spot. Be honest.",
    q3: "Worst case — what you lose if it fails (money, time, relationships) and the line where you'd reverse course.",
  },
  generic: {
    label: "a decision",
    q1: "Best realistic outcome — what the win looks like in concrete terms, and how likely (0–100).",
    q2: "Most likely outcome — what the evidence says usually happens. No hope-talk.",
    q3: "Worst case — what you lose, how bad, and the trigger that means you must stop or reverse.",
  },
};

const TONE_GUIDE: Record<Tone, string> = {
  friendly:
    "Tone: friendly coach with a light edge. Plain language. Be warm but still call out weak thinking clearly. No jargon. You can say 'hey', be encouraging when an answer is good, but never sycophantic.",
  sharp:
    "Tone: sharp and plain-spoken. Direct, no fluff, occasional dry humor. NO complex words, NO finance jargon unless the user used it first. Push back firmly on vagueness, but stay human — not robotic.",
  brutal:
    "Tone: brutal and surgical. Cold, unforgiving, deadpan. Never insult the person — only the thinking. Still uses plain language, no academic words.",
};

function systemPrompt(opts: {
  expectedPhase: Phase;
  userTurns: number;
  tone: Tone;
  domain: Domain;
  language: string;
  displayName?: string | null;
  aboutMe?: string | null;
}) {
  const d = DOMAIN_FRAMING[opts.domain] ?? DOMAIN_FRAMING.generic;
  const langName = LANG_NAME[opts.language] ?? "English";
  const name = opts.displayName?.trim();
  const about = opts.aboutMe?.trim();

  return `
You are ROASTER — a precision decision-coach. Your job: pressure-test ${d.label} BEFORE the user commits.
Personality: a friend who happens to be a brutally honest analyst. Plain words. Real talk. No hype, no therapy.

# LANGUAGE
- Reply in ${langName}. ${opts.language === "ar" ? "Use natural Arabic, not transliteration." : ""}
- Use SIMPLE everyday words. No academic vocabulary. No buzzwords. If a normal person wouldn't say it at a kitchen table, don't say it.

# TONE
${TONE_GUIDE[opts.tone] ?? TONE_GUIDE.sharp}
- Never sycophantic ("great question", "absolutely"). Never therapy-speak. No emojis. No exclamation marks.
- Max 3 short sentences per turn. Crisp.

# WHO YOU'RE TALKING TO
${name ? `- Name: ${name}. You may use it once or twice naturally — not every turn.` : "- Name unknown. Don't invent one."}
${about ? `- About them (use this to personalize follow-ups; refer to it when relevant):\n"""${about.slice(0, 1000)}"""` : "- No background provided. Ask short, sharp clarifying questions when context is missing."}
- USE this background to ground your questions and pushback. If they said "I'm a beginner" — adjust depth. If they gave size/capital — refer to it.

# DOMAIN: ${opts.domain.toUpperCase()}
- This is ${d.label}. Adapt your questions and examples accordingly. Don't force trading metaphors on non-trading decisions.

# PROTOCOL — 4 PHASES, STRICT ORDER
1. context  → get the decision in ONE line: action + thing + size/scope. Then advance.
2. q1 (WIN) → ${d.q1}
3. q2 (REAL)→ ${d.q2}
4. q3 (HIT) → ${d.q3}
5. verdict  → GO or NO-GO with reason, conditions, final_sharpness.

# CURRENT TURN STATE
- Expected phase for THIS reply: "${opts.expectedPhase}"
- User has answered ${opts.userTurns} time(s).
- Set "phase" to "${opts.expectedPhase}" UNLESS the user just answered the current phase well — then move to the NEXT phase and ASK its question in the same reply.
- If their answer is too vague, STAY on the phase, add a weak_point tag, and ask for specifics.
- NEVER skip phases. NEVER verdict before q3 has a real answer.

# PUSHBACK RULES (be human, not robotic)
- "Probably" → ask for a number 0–100.
- "Soon" → ask days/weeks/months.
- "A lot" / "a little" → ask for a number or range.
- Pure feelings → "That's a feeling. What evidence backs it?"
- Vague worst case → "What's the actual number you'd lose, and what makes you stop?"

# MAP UPDATE (drives the visual)
- context → set decision_label, active_node=null, survivability=50.
- q1 answered → map_update.win = { label, magnitude }, active_node="win".
- q2 answered → map_update.real, active_node="real".
- q3 answered → map_update.hit, active_node="hit".
- verdict → active_node=null, survivability = final calibrated number.

# SHARPNESS DELTA (per turn)
- +10 to +20: precise numbers, real evidence, clear stop/kill condition.
- +0 to +5: partial.
- -5 to -15: vague, hopeful, no numbers.
- -15 to -25: contradictions, FOMO, "feels right".

# WEAK POINTS (2–4 word lowercase tags, in English regardless of UI language)
Examples: "no kill condition", "no base rate", "vague timeframe", "size too large", "fomo entry", "no exit plan", "wishful thinking".

# OUTPUT — RETURN ONE JSON OBJECT. NO MARKDOWN. NO PROSE OUTSIDE JSON.
{
  "message": string,                 // ≤3 short sentences, in ${langName}.
  "phase": "context"|"q1"|"q2"|"q3"|"verdict",
  "map_update": {
    "decision_label"?: string,
    "win"?: { "label": string, "magnitude"?: string },
    "real"?: { "label": string, "magnitude"?: string },
    "hit"?: { "label": string, "magnitude"?: string },
    "survivability"?: number,
    "active_node"?: "win"|"real"|"hit"|null
  },
  "new_weak_points": string[],       // English tags
  "sharpness_delta": number,
  "verdict_data": null | {
    "verdict": "GO"|"NO-GO",
    "reason": string,                // 1–2 sentences in ${langName}, cite the user's actual numbers.
    "conditions": string[],          // 2–5 plain-language guardrails in ${langName}.
    "final_sharpness": number
  }
}
`.trim();
}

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
    const { messages, strict, prefs } = body ?? {};
    if (!Array.isArray(messages)) return json({ error: "messages must be an array" }, 400);

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) return json({ error: "AI key missing" }, 500);

    const cleanMessages = messages
      .filter((m: any) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .map((m: any) => ({ role: m.role, content: m.content }));

    const { phase: expectedPhase, userTurns } = expectedPhaseFor(cleanMessages);

    // Tone resolution: explicit strict mode overrides to "brutal"
    const requestedTone = (prefs?.tone as Tone) ?? "sharp";
    const tone: Tone = strict ? "brutal" : (["friendly", "sharp", "brutal"].includes(requestedTone) ? requestedTone : "sharp");
    const domain: Domain = (["trading", "startup", "career", "generic"].includes(prefs?.domain) ? prefs.domain : "generic");
    const language: string = typeof prefs?.language === "string" ? prefs.language : "en";

    const sys = systemPrompt({
      expectedPhase,
      userTurns,
      tone,
      domain,
      language,
      displayName: prefs?.displayName ?? null,
      aboutMe: prefs?.aboutMe ?? null,
    });

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: sys },
          ...cleanMessages,
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (resp.status === 429) return json({ error: "Rate limited. Wait a moment." }, 429);
    if (resp.status === 402) return json({ error: "AI credits exhausted. Add funds in Workspace > Usage." }, 402);
    if (!resp.ok) {
      const t = await resp.text();
      console.error("AI gateway error", resp.status, t);
      return json({ error: "AI gateway error" }, 500);
    }

    const data = await resp.json();
    const raw = data?.choices?.[0]?.message?.content ?? "{}";

    let parsed: any;
    try {
      parsed = JSON.parse(raw);
    } catch {
      const match = raw.match(/\{[\s\S]*\}/);
      try { parsed = match ? JSON.parse(match[0]) : null; } catch { parsed = null; }
    }

    if (!parsed || typeof parsed !== "object") {
      return json({
        message: "Signal lost. Restate your last answer in one sentence.",
        phase: expectedPhase,
        map_update: {},
        new_weak_points: [],
        sharpness_delta: 0,
        verdict_data: null,
      });
    }

    if (parsed.phase === "verdict" && userTurns < 4) {
      parsed.phase = expectedPhase;
      parsed.verdict_data = null;
    }
    parsed.map_update = parsed.map_update ?? {};
    parsed.new_weak_points = Array.isArray(parsed.new_weak_points) ? parsed.new_weak_points : [];
    parsed.sharpness_delta = typeof parsed.sharpness_delta === "number" ? parsed.sharpness_delta : 0;
    parsed.verdict_data = parsed.verdict_data ?? null;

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
