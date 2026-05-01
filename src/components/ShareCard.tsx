import { useEffect, useRef, useState } from "react";
import { RoastState } from "@/types/roast";
import { toast } from "sonner";

type Props = { state: RoastState };

/**
 * ShareCard — editorial-grade verdict poster.
 * Renders a 1200×1500 portrait canvas (ideal for IG / X / LinkedIn)
 * with brutalist typography, sharpness gauge, weak-point ledger and
 * watermark. Canvas is the source of truth for export AND preview.
 */
export default function ShareCard({ state }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!state.verdict) return;
    // Wait one frame so fonts are resolved from CSS
    const id = requestAnimationFrame(() => {
      paintCard(canvasRef.current, state);
      setReady(true);
    });
    return () => cancelAnimationFrame(id);
  }, [state]);

  if (!state.verdict) return null;

  const v = state.verdict;
  const isGo = v.verdict === "GO";

  const filename = () =>
    `roaster-${v.verdict.toLowerCase()}-${(state.decision_label || "verdict")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 40)}.png`;

  const download = () => {
    const c = canvasRef.current;
    if (!c) return;
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = filename();
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success("Card downloaded");
  };

  const copy = async () => {
    const c = canvasRef.current;
    if (!c) return;
    try {
      const blob: Blob = await new Promise((res, rej) =>
        c.toBlob((b) => (b ? res(b) : rej(new Error("blob"))), "image/png")
      );
      // @ts-ignore
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      toast.success("Card copied to clipboard");
    } catch {
      download();
    }
  };

  const shareNative = async () => {
    const c = canvasRef.current;
    if (!c) return;
    try {
      const blob: Blob = await new Promise((res, rej) =>
        c.toBlob((b) => (b ? res(b) : rej(new Error("blob"))), "image/png")
      );
      const file = new File([blob], filename(), { type: "image/png" });
      // @ts-ignore
      if (navigator.canShare?.({ files: [file] })) {
        // @ts-ignore
        await navigator.share({
          files: [file],
          title: `Roaster.AI — ${v.verdict}`,
          text: `${v.verdict} on "${state.decision_label}". Sharpness ${v.final_sharpness}/100.`,
        });
      } else {
        copy();
      }
    } catch {
      /* user cancelled */
    }
  };

  return (
    <div className="mt-6 fade-up">
      <div className="flex items-baseline justify-between mb-3">
        <p className="font-mono text-[10px] text-muted-foreground tracking-[0.25em]">
          [ SHAREABLE VERDICT CARD ]
        </p>
        <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em]">
          1200 × 1500 · PNG
        </p>
      </div>

      {/* Preview frame */}
      <div className="relative border border-hairline-bright bg-surface p-3">
        <div className="relative overflow-hidden shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)]">
          <canvas
            ref={canvasRef}
            width={1200}
            height={1500}
            className={`block w-full h-auto transition-opacity duration-300 ${
              ready ? "opacity-100" : "opacity-0"
            }`}
          />
        </div>
      </div>

      {/* Action bar */}
      <div className="mt-3 grid grid-cols-3 gap-px bg-hairline border border-hairline">
        <button
          onClick={download}
          className={`group bg-background py-3 px-4 font-mono text-xs tracking-[0.15em] hover:bg-surface transition-colors ${
            isGo ? "text-go" : "text-nogo"
          }`}
        >
          ↓ DOWNLOAD
          <span className="block text-[9px] text-muted-foreground tracking-[0.2em] mt-1 group-hover:text-foreground">
            SAVE .PNG
          </span>
        </button>
        <button
          onClick={copy}
          className="group bg-background py-3 px-4 font-mono text-xs tracking-[0.15em] text-foreground hover:bg-surface transition-colors"
        >
          ⧉ COPY
          <span className="block text-[9px] text-muted-foreground tracking-[0.2em] mt-1 group-hover:text-foreground">
            TO CLIPBOARD
          </span>
        </button>
        <button
          onClick={shareNative}
          className="group bg-background py-3 px-4 font-mono text-xs tracking-[0.15em] text-primary hover:bg-surface transition-colors"
        >
          ↗ SHARE
          <span className="block text-[9px] text-muted-foreground tracking-[0.2em] mt-1 group-hover:text-foreground">
            SYSTEM SHEET
          </span>
        </button>
      </div>

      <p className="font-mono text-[10px] text-muted-foreground/70 mt-3 leading-relaxed">
        // No account needed. Card renders locally — your data never leaves the browser.
      </p>
    </div>
  );
}

// ============================================================================
// CANVAS PAINTER — editorial poster
// ============================================================================

function paintCard(canvas: HTMLCanvasElement | null, state: RoastState) {
  if (!canvas || !state.verdict) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const W = canvas.width;
  const H = canvas.height;
  const v = state.verdict;
  const isGo = v.verdict === "GO";

  // Theme tokens
  const css = getComputedStyle(document.documentElement);
  const hsl = (name: string, fallback: string) => {
    const raw = css.getPropertyValue(name).trim();
    return raw ? `hsl(${raw})` : fallback;
  };
  const bg = hsl("--background", "#070707");
  const surface = hsl("--surface", "#0c0c0c");
  const fg = hsl("--foreground", "#dedede");
  const muted = hsl("--muted-foreground", "#8a8a8a");
  const hair = hsl("--hairline-bright", "#292929");
  const accent = isGo ? hsl("--go", "#c9a84c") : hsl("--nogo", "#c0392b");
  const primary = hsl("--primary", "#c9a84c");

  const mono = `'IBM Plex Mono', ui-monospace, monospace`;
  const display = `'Bebas Neue', 'IBM Plex Mono', sans-serif`;

  // ── Background ─────────────────────────────────────────────────────────────
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft radial glow from accent
  const grad = ctx.createRadialGradient(W * 0.85, H * 0.15, 50, W * 0.85, H * 0.15, 900);
  grad.addColorStop(0, isGo ? "hsla(45, 56%, 54%, 0.10)" : "hsla(6, 63%, 46%, 0.10)");
  grad.addColorStop(1, "transparent");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Faint grid texture
  ctx.strokeStyle = "hsla(0, 0%, 100%, 0.018)";
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y < H; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  const PAD = 64;

  // ── Top ticker bar ─────────────────────────────────────────────────────────
  ctx.fillStyle = surface;
  ctx.fillRect(0, 0, W, 56);
  ctx.strokeStyle = hair;
  ctx.beginPath();
  ctx.moveTo(0, 56);
  ctx.lineTo(W, 56);
  ctx.stroke();

  ctx.fillStyle = primary;
  ctx.font = `600 14px ${mono}`;
  ctx.textBaseline = "middle";
  ctx.fillText("» ROASTER.AI", PAD, 28);

  ctx.fillStyle = muted;
  ctx.font = `12px ${mono}`;
  const ticker = `[ ${nowStamp()} · PRECISION RISK MANAGEMENT · LIVE TRANSCRIPT ]`;
  ctx.textAlign = "center";
  ctx.fillText(ticker, W / 2, 28);

  ctx.textAlign = "right";
  ctx.fillStyle = accent;
  ctx.fillText(`● ${isGo ? "GO" : "NO-GO"}`, W - PAD, 28);
  ctx.textAlign = "left";
  ctx.textBaseline = "top";

  // ── Header label ───────────────────────────────────────────────────────────
  let y = 100;
  ctx.fillStyle = muted;
  ctx.font = `12px ${mono}`;
  ctx.fillText("[ DECISION UNDER REVIEW ]", PAD, y);

  ctx.fillStyle = muted;
  ctx.textAlign = "right";
  ctx.fillText(`CASE #${shortHash(state.decision_label || "x")}`, W - PAD, y);
  ctx.textAlign = "left";

  y += 28;

  // Decision label (display, big, wrapped)
  ctx.fillStyle = fg;
  ctx.font = `700 56px ${display}`;
  const lblLines = wrapText(
    ctx,
    (state.decision_label || "Untitled decision").toUpperCase(),
    PAD,
    y,
    W - PAD * 2,
    62,
    2
  );
  y += lblLines * 62 + 12;

  // Thin accent line
  ctx.strokeStyle = hair;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PAD, y);
  ctx.lineTo(W - PAD, y);
  ctx.stroke();
  y += 40;

  // ── Massive verdict block ──────────────────────────────────────────────────
  // Vertical accent stripe
  ctx.fillStyle = accent;
  ctx.fillRect(PAD, y, 6, 220);

  // VERDICT word
  ctx.fillStyle = accent;
  ctx.font = `900 220px ${display}`;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(v.verdict, PAD + 30, y + 190);
  ctx.textBaseline = "top";

  // Right-side stat block (sharpness gauge)
  const gaugeX = W - PAD - 380;
  const gaugeY = y + 10;
  drawGauge(ctx, gaugeX, gaugeY, 380, 200, v.final_sharpness, {
    accent,
    fg,
    muted,
    hair,
    mono,
    display,
  });

  y += 240;

  // ── Reasoning ──────────────────────────────────────────────────────────────
  ctx.fillStyle = muted;
  ctx.font = `12px ${mono}`;
  ctx.fillText("» REASONING", PAD, y);
  y += 22;

  ctx.fillStyle = fg;
  ctx.font = `400 22px ${mono}`;
  const reasonLines = wrapText(ctx, v.reason, PAD, y, W - PAD * 2, 32, 5);
  y += reasonLines * 32 + 28;

  // ── Two-column footer: conditions / weak points ────────────────────────────
  const colW = (W - PAD * 2 - 40) / 2;
  const colY = y;

  // Column 1 — Conditions
  ctx.fillStyle = muted;
  ctx.font = `12px ${mono}`;
  ctx.fillText(isGo ? "» REQUIRED CONDITIONS" : "» BEFORE YOU RECONSIDER", PAD, colY);
  let c1y = colY + 24;
  if (v.conditions?.length) {
    ctx.fillStyle = fg;
    ctx.font = `400 16px ${mono}`;
    for (const c of v.conditions.slice(0, 4)) {
      ctx.fillStyle = accent;
      ctx.fillText("›", PAD, c1y);
      ctx.fillStyle = fg;
      const used = wrapText(ctx, c, PAD + 22, c1y, colW - 22, 22, 2);
      c1y += used * 22 + 6;
    }
  } else {
    ctx.fillStyle = muted;
    ctx.font = `400 14px ${mono}`;
    ctx.fillText("// none specified", PAD, c1y);
  }

  // Column 2 — Weak points
  const col2X = PAD + colW + 40;
  ctx.fillStyle = muted;
  ctx.font = `12px ${mono}`;
  ctx.fillText("» WEAK POINTS DETECTED", col2X, colY);
  let c2y = colY + 24;
  const wp = state.weak_points?.slice(0, 4) ?? [];
  if (wp.length) {
    ctx.font = `400 16px ${mono}`;
    for (let i = 0; i < wp.length; i++) {
      ctx.fillStyle = muted;
      ctx.font = `600 12px ${mono}`;
      ctx.fillText(String(i + 1).padStart(2, "0"), col2X, c2y + 4);
      ctx.fillStyle = fg;
      ctx.font = `400 16px ${mono}`;
      const used = wrapText(ctx, wp[i], col2X + 30, c2y, colW - 30, 22, 2);
      c2y += used * 22 + 6;
    }
  } else {
    ctx.fillStyle = muted;
    ctx.font = `400 14px ${mono}`;
    ctx.fillText("// none flagged", col2X, c2y);
  }

  // ── Bottom watermark bar ───────────────────────────────────────────────────
  const footerY = H - 80;
  ctx.strokeStyle = hair;
  ctx.beginPath();
  ctx.moveTo(PAD, footerY);
  ctx.lineTo(W - PAD, footerY);
  ctx.stroke();

  ctx.fillStyle = primary;
  ctx.font = `600 16px ${mono}`;
  ctx.textBaseline = "middle";
  ctx.fillText("» ROASTER.AI", PAD, footerY + 32);

  ctx.fillStyle = muted;
  ctx.font = `12px ${mono}`;
  ctx.textAlign = "center";
  ctx.fillText("risk-roaster.lovable.app", W / 2, footerY + 32);

  ctx.fillStyle = muted;
  ctx.textAlign = "right";
  ctx.fillText("GET YOUR DECISION ROASTED →", W - PAD, footerY + 32);
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
}

// ── Gauge ────────────────────────────────────────────────────────────────────
function drawGauge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  value: number,
  t: { accent: string; fg: string; muted: string; hair: string; mono: string; display: string }
) {
  // Frame
  ctx.strokeStyle = t.hair;
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);

  // Label
  ctx.fillStyle = t.muted;
  ctx.font = `12px ${t.mono}`;
  ctx.textBaseline = "top";
  ctx.fillText("SHARPNESS INDEX", x + 16, y + 14);

  ctx.textAlign = "right";
  ctx.fillText("/ 100", x + w - 16, y + 14);
  ctx.textAlign = "left";

  // Big number
  ctx.fillStyle = t.accent;
  ctx.font = `900 110px ${t.display}`;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(String(value).padStart(2, "0"), x + 16, y + 120);
  ctx.textBaseline = "top";

  // Tick scale
  const barX = x + 16;
  const barY = y + h - 30;
  const barW = w - 32;
  ctx.fillStyle = t.hair;
  ctx.fillRect(barX, barY, barW, 4);
  ctx.fillStyle = t.accent;
  ctx.fillRect(barX, barY, (barW * Math.max(0, Math.min(100, value))) / 100, 4);

  // Tick marks
  for (let i = 0; i <= 10; i++) {
    const tx = barX + (barW * i) / 10;
    ctx.strokeStyle = i % 5 === 0 ? t.fg : t.hair;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tx, barY - 6);
    ctx.lineTo(tx, barY - 1);
    ctx.stroke();
  }
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const words = text.split(/\s+/);
  let line = "";
  let lines = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? line + " " + words[i] : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      if (lines + 1 === maxLines) {
        let truncated = line;
        while (ctx.measureText(truncated + "…").width > maxWidth && truncated.length > 0) {
          truncated = truncated.slice(0, -1);
        }
        // append remaining words as ellipsis
        ctx.fillText(truncated + "…", x, y + lines * lineHeight);
        return lines + 1;
      }
      ctx.fillText(line, x, y + lines * lineHeight);
      line = words[i];
      lines++;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, y + lines * lineHeight);
    lines++;
  }
  return lines;
}

function nowStamp() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}.${pad(d.getUTCMonth() + 1)}.${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
}

function shortHash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h).toString(16).slice(0, 6).toUpperCase().padStart(6, "0");
}
