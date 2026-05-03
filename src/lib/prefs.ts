export const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
  { code: "es", label: "Español" },
  { code: "ar", label: "العربية" },
] as const;

export const DOMAINS = [
  { id: "trading", label: "Trading / Investing", hint: "Trades, sizing, entries & exits" },
  { id: "startup", label: "Startup / Founder", hint: "Pivot, hire, raise, quit" },
  { id: "career", label: "Career & Life", hint: "Job moves, big buys, relationships" },
  { id: "generic", label: "Anything else", hint: "Any decision — Roaster adapts" },
] as const;

export const TONES = [
  { id: "friendly", label: "Friendly coach", hint: "Warm. Calls out gently." },
  { id: "sharp", label: "Sharp & plain", hint: "Direct. No fluff. Some bite." },
  { id: "brutal", label: "Brutal", hint: "Surgical. Zero comfort." },
] as const;

export type DomainId = typeof DOMAINS[number]["id"];
export type ToneId = typeof TONES[number]["id"];
export type LangCode = typeof LANGUAGES[number]["code"];
