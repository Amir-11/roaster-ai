import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export default function Paywall({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [canDismiss, setCanDismiss] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCanDismiss(false);
    const t = setTimeout(() => setCanDismiss(true), 4000);
    return () => clearTimeout(t);
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center px-4 fade-up">
      <div className="w-full max-w-md border bg-[#050505] p-8" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
        <p className="font-mono text-[8px] tracking-[0.3em] mb-6" style={{ color: "#444" }}>[ ROASTER PRO ]</p>

        <h2 className="font-display text-[24px] leading-tight text-foreground">
          Find out if you have an edge.<br />
          Or if you just got lucky.
        </h2>

        <p className="font-mono text-[11px] mt-6" style={{ color: "#555", lineHeight: 1.9 }}>
          Unlimited roasts. Unlimited post-mortems.<br />
          Full pattern profile. Decision journal.<br />
          Verdict cards. Post-mortem share cards.<br />
          Everything.
        </p>

        <div className="grid grid-cols-2 gap-3 mt-8">
          <div className="border p-4" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
            <p className="font-mono text-[18px] text-foreground">$29 / month</p>
            <p className="font-mono text-[9px] mt-1" style={{ color: "#333" }}>billed monthly</p>
          </div>
          <div className="border-2 border-primary p-4">
            <p className="font-mono text-[18px] text-primary">$199 / year</p>
            <p className="font-mono text-[9px] mt-1" style={{ color: "#555" }}>$16.58/month · save 2 months</p>
          </div>
        </div>

        <Link
          to="/pricing"
          onClick={onClose}
          className="block text-center mt-6 font-mono text-sm font-bold py-3 bg-primary text-black hover:bg-primary/90"
        >
          UPGRADE TO PRO →
        </Link>

        <p className="font-mono text-[9px] text-center mt-4" style={{ color: "#1E1E1E" }}>
          ROASTER.AI is a logic tool, not financial advice. NFA.
        </p>

        {canDismiss && (
          <button
            onClick={onClose}
            className="block mx-auto mt-3 font-mono text-[9px]"
            style={{ color: "#1A1A1A" }}
          >
            not yet
          </button>
        )}
      </div>
    </div>
  );
}
