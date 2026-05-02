// Lightweight WebAudio SFX engine — no assets, all synthesized.
// Designed to feel like a brutalist terminal: clicks, beeps, alarms.

let ctx: AudioContext | null = null;
let muted = typeof window !== "undefined" && localStorage.getItem("roaster_muted") === "1";

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (muted) return null;
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

export function setMuted(v: boolean) {
  muted = v;
  try {
    localStorage.setItem("roaster_muted", v ? "1" : "0");
  } catch {}
}
export function isMuted() {
  return muted;
}

function tone(opts: {
  freq: number;
  dur?: number;
  type?: OscillatorType;
  gain?: number;
  sweepTo?: number;
  delay?: number;
}) {
  const a = ac();
  if (!a) return;
  const { freq, dur = 0.08, type = "square", gain = 0.06, sweepTo, delay = 0 } = opts;
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (sweepTo) osc.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  type() {
    tone({ freq: 1400 + Math.random() * 200, dur: 0.025, type: "square", gain: 0.02 });
  },
  send() {
    tone({ freq: 880, dur: 0.06, type: "square", gain: 0.05, sweepTo: 1320 });
  },
  receive() {
    tone({ freq: 520, dur: 0.05, type: "sine", gain: 0.05 });
    tone({ freq: 780, dur: 0.05, type: "sine", gain: 0.04, delay: 0.05 });
  },
  weak() {
    // alert: down-sweep
    tone({ freq: 700, dur: 0.18, type: "sawtooth", gain: 0.05, sweepTo: 220 });
  },
  go() {
    tone({ freq: 660, dur: 0.12, type: "square", gain: 0.06 });
    tone({ freq: 990, dur: 0.14, type: "square", gain: 0.06, delay: 0.12 });
    tone({ freq: 1320, dur: 0.22, type: "triangle", gain: 0.07, delay: 0.26 });
  },
  nogo() {
    // klaxon
    tone({ freq: 220, dur: 0.18, type: "sawtooth", gain: 0.07 });
    tone({ freq: 180, dur: 0.18, type: "sawtooth", gain: 0.07, delay: 0.2 });
    tone({ freq: 140, dur: 0.28, type: "sawtooth", gain: 0.07, delay: 0.42 });
  },
  click() {
    tone({ freq: 1800, dur: 0.02, type: "square", gain: 0.03 });
  },
};
