import { RoastState } from "@/types/roast";

type Props = { state: RoastState };

export default function DecisionMap({ state }: Props) {
  const { win, real, hit, active_node, survivability, weak_points, decision_label, phase, sharpness, verdict } = state;

  const W = 480;
  const H = 380;

  const node = (
    cx: number,
    cy: number,
    label: string,
    sub: string | undefined,
    color: string,
    active: boolean,
    visible: boolean,
  ) => (
    <g opacity={visible ? 1 : 0.25} className="transition-opacity">
      {active && (
        <circle cx={cx} cy={cy} r={26} fill="none" stroke={color} strokeOpacity={0.6}>
          <animate attributeName="r" values="22;30;22" dur="2s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.6;0.1;0.6" dur="2s" repeatCount="indefinite" />
        </circle>
      )}
      <circle cx={cx} cy={cy} r={14} fill="hsl(var(--background))" stroke={color} strokeWidth={1.5} />
      <circle cx={cx} cy={cy} r={4} fill={color} />
      <text x={cx} y={cy - 26} textAnchor="middle" className="font-display" fontSize="14" fill={color}>
        {label}
      </text>
      {sub && (
        <text x={cx} y={cy + 32} textAnchor="middle" className="font-mono" fontSize="9" fill="hsl(var(--muted-foreground))">
          {sub.length > 28 ? sub.slice(0, 28) + "…" : sub}
        </text>
      )}
    </g>
  );

  const winVisible = !!win || phase !== "context";
  const realVisible = !!real || ["q2", "q3", "verdict"].includes(phase);
  const hitVisible = !!hit || ["q3", "verdict"].includes(phase);

  const survBar = Math.max(0, Math.min(100, survivability));
  const survColor = survBar > 65 ? "hsl(var(--go))" : survBar > 35 ? "hsl(var(--warning))" : "hsl(var(--nogo))";

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b border-hairline px-4 py-3 flex items-center justify-between">
        <div>
          <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em]">[ DECISION MAP ]</p>
          <p className="font-mono text-xs text-foreground mt-0.5 truncate max-w-[280px]">
            {decision_label || "// awaiting context"}
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em]">SHARPNESS</p>
          <p className="font-display text-2xl text-primary leading-none">{Math.round(sharpness)}</p>
        </div>
      </div>

      {/* SVG Map */}
      <div className="flex-1 relative scanlines">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full">
          {/* grid */}
          <defs>
            <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="hsl(var(--hairline))" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width={W} height={H} fill="url(#grid)" />

          {/* connecting dashed lines */}
          <line x1={W * 0.25} y1={H * 0.35} x2={W * 0.5} y2={H * 0.65} stroke="hsl(var(--hairline-bright))" strokeWidth="1" strokeDasharray="4 4" opacity={winVisible && realVisible ? 1 : 0.2} />
          <line x1={W * 0.5} y1={H * 0.65} x2={W * 0.75} y2={H * 0.35} stroke="hsl(var(--hairline-bright))" strokeWidth="1" strokeDasharray="4 4" opacity={realVisible && hitVisible ? 1 : 0.2} />
          <line x1={W * 0.25} y1={H * 0.35} x2={W * 0.75} y2={H * 0.35} stroke="hsl(var(--hairline-bright))" strokeWidth="1" strokeDasharray="4 4" opacity={winVisible && hitVisible ? 1 : 0.15} />

          {node(W * 0.25, H * 0.35, "WIN", win?.magnitude ?? win?.label, "hsl(var(--go))", active_node === "win", winVisible)}
          {node(W * 0.5, H * 0.65, "REAL", real?.magnitude ?? real?.label, "hsl(var(--foreground))", active_node === "real", realVisible)}
          {node(W * 0.75, H * 0.35, "HIT", hit?.magnitude ?? hit?.label, "hsl(var(--nogo))", active_node === "hit", hitVisible)}
        </svg>
      </div>

      {/* Survivability */}
      <div className="border-t border-hairline px-4 py-3">
        <div className="flex items-center justify-between mb-1.5">
          <span className="font-mono text-[10px] text-muted-foreground tracking-[0.2em]">SURVIVABILITY</span>
          <span className="font-mono text-xs" style={{ color: survColor }}>{Math.round(survBar)}%</span>
        </div>
        <div className="h-1.5 bg-surface-2 border border-hairline relative overflow-hidden">
          <div className="h-full transition-all duration-500" style={{ width: `${survBar}%`, background: survColor }} />
        </div>
      </div>

      {/* Weak points */}
      <div className="border-t border-hairline px-4 py-3 max-h-40 overflow-auto">
        <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em] mb-2">[ WEAK POINTS ]</p>
        {weak_points.length === 0 ? (
          <p className="font-mono text-xs text-muted-foreground">// none detected yet</p>
        ) : (
          <ul className="space-y-1">
            {weak_points.map((w, i) => (
              <li key={i} className="font-mono text-xs text-nogo flex gap-2 fade-up">
                <span>×</span><span>{w}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Verdict footer */}
      {verdict && (
        <div className={`border-t-2 px-4 py-4 ${verdict.verdict === "GO" ? "border-go bg-go/5" : "border-nogo bg-nogo/5"}`}>
          <p className="font-mono text-[10px] text-muted-foreground tracking-[0.2em]">VERDICT</p>
          <p className={`font-display text-5xl ${verdict.verdict === "GO" ? "text-go" : "text-nogo"}`}>
            {verdict.verdict}
          </p>
        </div>
      )}
    </div>
  );
}
