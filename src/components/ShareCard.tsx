import { useEffect, useRef } from "react";
import { RoastState } from "@/types/roast";

type Props = {
  state: RoastState;
};

/**
 * ShareCard — renders a printable verdict card (preview) and exposes
 * a sibling helper to export the same composition as a high-res PNG via
 * a pure <canvas>. We render the preview with HTML for crispness, and
 * separately paint a canvas for the download to avoid html-to-image deps.
 */
export default function ShareCard({ state }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!state.verdict) return;
    paintCard(canvasRef.current, state);
  }, [state]);

  if (!state.verdict) return null;

  const v = state.verdict;
  const isGo = v.verdict === "GO";

  const download = () => {
    const c = canvasRef.current;
    if (!c) return;
    const url = c.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `roaster-${(state.decision_label || "verdict")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 40)}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const copy = async () => {
    const c = canvasRef.current;
    if (!c) return;
    try {
      const blob: Blob = await new Promise((res, rej) =>
        c.toBlob((b) => (b ? res(b) : rej(new Error("blob failed"))), "image/png")
      );
      // @ts-ignore - ClipboardItem exists in modern browsers
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    } catch {
      // silent — fall back to download
      download();
    }
  };

  return (
    <div className="mt-4 border border-hairline p-4 bg-surface">
      <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em] mb-3">
        [ SHARE CARD / 1200×630 ]
      </p>

      {/* Preview — visual only. Canvas is the source of truth for export. */}
      <div className="relative w-full overflow-hidden border border-hairline-bright bg-background">
        <canvas
          ref={canvasRef}
          width={1200}
          height={630}
          className="block w-full h-auto"
        />
      </div>

      <div className="flex gap-2 mt-4">
        <button
          onClick={download}
          className={`font-mono text-xs px-4 py-2 border ${
            isGo ? "border-go hover:bg-go hover:text-background" : "border-nogo hover:bg-nogo hover:text-background"
          } transition-colors`}
        >
          DOWNLOAD .PNG
        </button>
        <button
          onClick={copy}
          className="font-mono text-xs px-4 py-2 border border-hairline-bright hover:border-primary hover:text-primary"
        >
          COPY IMAGE
        </button>
      </div>
    </div>
  );
}

// ---- Canvas painter ----------------------------------------------------------

function paintCard(canvas: HTMLCanvasElement | null, state: RoastState) {
  if (!canvas || !state.verdict) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const W = canvas.width;
  const H = canvas.height;
  const v = state.verdict;
  const isGo = v.verdict === "GO";

  // Resolve theme colors from CSS vars (HSL) — fallback to literals if missing.
  const css = getComputedStyle(document.documentElement);
  const hsl = (name: string, fallback: string) => {
    const raw = css.getPropertyValue(name).trim();
    return raw ? `hsl(${raw})` : fallback;
  };
  const bg = hsl("--background", "#0a0a0a");
  const fg = hsl("--foreground", "#fafafa");
  const muted = hsl("--muted-foreground", "#888");
  const hair = hsl("--hairline-bright", "#333");
  const accent = isGo ? hsl("--go", "#22c55e") : hsl("--nogo", "#ef4444");
  const primary = hsl("--primary", "#facc15");

  // Background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Outer frame
  ctx.strokeStyle = hair;
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, W - 64, H - 64);

  const mono = `'JetBrains Mono', 'IBM Plex Mono', ui-monospace, monospace`;
  const display = `'Inter', system-ui, sans-serif`;

  // Brand
  ctx.fillStyle = muted;
  ctx.font = `600 14px ${mono}`;
  ctx.textBaseline = "top";
  ctx.fillText("» ROASTER.AI", 64, 64);

  ctx.fillStyle = muted;
  ctx.font = `12px ${mono}`;
  ctx.textAlign = "right";
  ctx.fillText("[ FINAL VERDICT ]", W - 64, 64);
  ctx.textAlign = "left";

  // Decision label
  ctx.fillStyle = muted;
  ctx.font = `12px ${mono}`;
  ctx.fillText("DECISION", 64, 130);

  ctx.fillStyle = fg;
  ctx.font = `600 32px ${display}`;
  wrapText(ctx, state.decision_label || "Untitled decision", 64, 160, W - 128, 38, 2);

  // Verdict block (left column)
  const verdictY = 250;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.strokeRect(64, verdictY, 520, 280);

  ctx.fillStyle = accent;
  ctx.font = `900 160px ${display}`;
  ctx.textBaseline = "middle";
  ctx.fillText(v.verdict, 90, verdictY + 130);
  ctx.textBaseline = "top";

  ctx.fillStyle = muted;
  ctx.font = `12px ${mono}`;
  ctx.fillText(`SHARPNESS ${v.final_sharpness}/100`, 90, verdictY + 230);

  // Sharpness bar
  const barX = 90;
  const barY = verdictY + 250;
  const barW = 470;
  ctx.fillStyle = hair;
  ctx.fillRect(barX, barY, barW, 6);
  ctx.fillStyle = accent;
  ctx.fillRect(barX, barY, barW * (v.final_sharpness / 100), 6);

  // Reason (right column)
  ctx.fillStyle = muted;
  ctx.font = `12px ${mono}`;
  ctx.fillText("REASONING", 624, verdictY);

  ctx.fillStyle = fg;
  ctx.font = `18px ${mono}`;
  wrapText(ctx, v.reason, 624, verdictY + 30, W - 624 - 64, 26, 6);

  // Conditions
  if (v.conditions?.length) {
    const cy = verdictY + 30 + 26 * 6 + 10;
    ctx.fillStyle = muted;
    ctx.font = `12px ${mono}`;
    ctx.fillText("CONDITIONS", 624, cy);
    ctx.fillStyle = fg;
    ctx.font = `14px ${mono}`;
    let y = cy + 22;
    for (const c of v.conditions.slice(0, 3)) {
      const line = `› ${c}`;
      const lines = wrapText(ctx, line, 624, y, W - 624 - 64, 20, 2);
      y += lines * 20 + 4;
    }
  }

  // Footer
  ctx.strokeStyle = hair;
  ctx.beginPath();
  ctx.moveTo(64, H - 86);
  ctx.lineTo(W - 64, H - 86);
  ctx.stroke();

  ctx.fillStyle = primary;
  ctx.font = `12px ${mono}`;
  ctx.fillText("risk-roaster.lovable.app", 64, H - 70);

  ctx.fillStyle = muted;
  ctx.textAlign = "right";
  ctx.fillText("PRECISION RISK MANAGEMENT", W - 64, H - 70);
  ctx.textAlign = "left";
}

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
        // ellipsize
        let truncated = line;
        while (ctx.measureText(truncated + "…").width > maxWidth && truncated.length > 0) {
          truncated = truncated.slice(0, -1);
        }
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
