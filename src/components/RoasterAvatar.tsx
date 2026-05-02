import { useEffect, useState } from "react";

export type AvatarMood = "idle" | "thinking" | "roasting" | "go" | "nogo";

type Props = {
  mood: AvatarMood;
  size?: number;
  pulse?: boolean;
};

/**
 * ROASTER — a CRT-monitor "interrogator" avatar, drawn entirely in SVG.
 * Reacts to mood: eye shape, mouth, scanline jitter, accent color.
 */
export default function RoasterAvatar({ mood, size = 56, pulse = false }: Props) {
  const [blink, setBlink] = useState(false);
  const [glitch, setGlitch] = useState(false);

  // Random blink
  useEffect(() => {
    const t = setInterval(() => {
      setBlink(true);
      setTimeout(() => setBlink(false), 120);
    }, 2400 + Math.random() * 2200);
    return () => clearInterval(t);
  }, []);

  // Glitch on mood change / when thinking
  useEffect(() => {
    if (mood !== "thinking" && mood !== "roasting") return;
    const t = setInterval(() => {
      setGlitch(true);
      setTimeout(() => setGlitch(false), 90);
    }, 900);
    return () => clearInterval(t);
  }, [mood]);

  const accent =
    mood === "go"
      ? "hsl(var(--go))"
      : mood === "nogo"
      ? "hsl(var(--nogo))"
      : mood === "roasting"
      ? "hsl(var(--warning))"
      : "hsl(var(--primary))";

  // Eye shape per mood
  const eyeY = blink ? 30 : mood === "nogo" ? 28 : 26;
  const eyeH = blink ? 1 : mood === "thinking" ? 4 : 6;
  const mouthPath =
    mood === "go"
      ? "M22 50 Q32 54 42 50" // slight smirk
      : mood === "nogo"
      ? "M22 54 Q32 48 42 54" // frown
      : mood === "roasting"
      ? "M22 52 L42 52" // flat aggressive line
      : mood === "thinking"
      ? "M24 52 Q32 50 40 52"
      : "M24 52 L40 52";

  const jitter = glitch ? `translate(${Math.random() * 2 - 1}px, ${Math.random() * 2 - 1}px)` : undefined;

  return (
    <div
      className={`relative inline-block ${pulse ? "animate-pulse" : ""}`}
      style={{ width: size, height: size, transform: jitter, transition: "transform 60ms" }}
      aria-label={`Roaster avatar: ${mood}`}
    >
      <svg viewBox="0 0 64 64" width={size} height={size}>
        <defs>
          <linearGradient id="screen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--surface-2))" />
            <stop offset="100%" stopColor="hsl(var(--surface))" />
          </linearGradient>
          <pattern id="scan" width="2" height="2" patternUnits="userSpaceOnUse">
            <rect width="2" height="1" fill="hsl(var(--background))" opacity="0.35" />
          </pattern>
        </defs>

        {/* Outer chassis */}
        <rect x="2" y="4" width="60" height="56" rx="3" fill="hsl(var(--surface))" stroke="hsl(var(--hairline-bright))" />
        {/* Screen */}
        <rect x="6" y="8" width="52" height="40" rx="2" fill="url(#screen)" />
        <rect x="6" y="8" width="52" height="40" rx="2" fill="url(#scan)" opacity="0.6" />

        {/* Eyes */}
        <rect x="18" y={eyeY} width="8" height={eyeH} fill={accent} rx="1" />
        <rect x="38" y={eyeY} width="8" height={eyeH} fill={accent} rx="1" />

        {/* Pupil dot when thinking — animated */}
        {mood === "thinking" && (
          <>
            <circle cx="22" cy={eyeY + eyeH / 2} r="1" fill="hsl(var(--background))">
              <animate attributeName="cx" values="22;26;22" dur="1.2s" repeatCount="indefinite" />
            </circle>
            <circle cx="42" cy={eyeY + eyeH / 2} r="1" fill="hsl(var(--background))">
              <animate attributeName="cx" values="42;46;42" dur="1.2s" repeatCount="indefinite" />
            </circle>
          </>
        )}

        {/* Mouth */}
        <path d={mouthPath} stroke={accent} strokeWidth="2" fill="none" strokeLinecap="square" />

        {/* Status LED */}
        <circle cx="55" cy="54" r="2" fill={accent}>
          {(mood === "thinking" || mood === "roasting") && (
            <animate attributeName="opacity" values="1;0.2;1" dur="0.7s" repeatCount="indefinite" />
          )}
        </circle>

        {/* Stand */}
        <rect x="26" y="58" width="12" height="2" fill="hsl(var(--hairline-bright))" />

        {/* Glitch slash */}
        {glitch && (
          <rect x="6" y={10 + Math.random() * 30} width="52" height="1.5" fill={accent} opacity="0.5" />
        )}
      </svg>
    </div>
  );
}
