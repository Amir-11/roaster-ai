import { Link } from "react-router-dom";

export default function Paywall({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center px-6">
      <div className="w-full max-w-lg border border-primary bg-surface scanlines">
        <div className="border-b border-hairline px-6 py-3 flex items-center justify-between">
          <p className="font-mono text-[10px] text-primary tracking-[0.3em]">[ ACCESS DENIED ]</p>
          <button onClick={onClose} className="font-mono text-xs text-muted-foreground hover:text-foreground">×</button>
        </div>
        <div className="p-8">
          <h2 className="font-display text-5xl">FREE LIMIT REACHED.</h2>
          <p className="font-mono text-sm text-muted-foreground mt-4">
            You've used your 3 monthly roasts. The market doesn't wait. Neither does the agent.
          </p>
          <ul className="mt-6 space-y-2 font-mono text-sm">
            <li className="flex gap-2"><span className="text-primary">›</span> UNLIMITED ROASTS</li>
            <li className="flex gap-2"><span className="text-primary">›</span> FULL JOURNAL + SHARPNESS TREND</li>
            <li className="flex gap-2"><span className="text-primary">›</span> STRICT MODE (more unforgiving)</li>
          </ul>
          <Link
            to="/pricing"
            className="block text-center mt-8 font-mono text-sm py-3 bg-primary text-primary-foreground hover:bg-primary/90"
          >
            UPGRADE TO PRO — $15/MO →
          </Link>
        </div>
      </div>
    </div>
  );
}
