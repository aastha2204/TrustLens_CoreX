/**
 * Semicircular Web Audio Signal Level Meter.
 * Displays live audio amplitude ONLY — explicitly separated from Scam Risk.
 */
export function VoiceAnalysisMeter({ level = 0, status = "Ready" }) {
  const clamped = Math.max(0, Math.min(100, Math.round(level)));
  const radius = 58;
  const cx = 74;
  const cy = 72;
  const circumference = Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;
  // Needle rotates from -90deg (left) to +90deg (right)
  const angleDeg = -90 + (clamped / 100) * 180;

  return (
    <div className="rounded-xl border border-teal-500/20 bg-[#0B1220] p-4 flex flex-col items-center justify-between gap-2 text-center h-full">
      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-teal-300/80">
        Signal Level
      </span>

      <div className="relative w-[148px] h-[90px]">
        <svg viewBox="0 0 148 90" className="w-full h-full">
          <defs>
            <linearGradient id="vg-meter-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0D9488" />
              <stop offset="65%" stopColor="#22D3EE" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>
          {/* Track */}
          <path
            d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
            fill="none"
            stroke="rgba(148,163,184,0.2)"
            strokeWidth="10"
            strokeLinecap="round"
          />
          {/* Active arc */}
          <path
            d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
            fill="none"
            stroke="url(#vg-meter-grad)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-100"
          />
          {/* Animated needle */}
          <g
            transform={`rotate(${angleDeg} ${cx} ${cy})`}
            className="transition-transform duration-100"
          >
            <line
              x1={cx}
              y1={cy}
              x2={cx}
              y2={cy - radius + 12}
              stroke="#E2E8F0"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx={cx} cy={cy} r="4.5" fill="#22D3EE" />
          </g>
        </svg>

        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
          <span className="font-mono text-lg font-semibold text-white tabular-nums leading-none">
            {clamped}%
          </span>
        </div>
      </div>

      <div className="space-y-1">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-500/10 px-2.5 py-0.5 font-mono text-[10px] text-teal-200">
          <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
          {status}
        </span>
        <p className="text-[10px] text-slate-400 leading-tight">
          Audio loudness only — not scam risk.
        </p>
      </div>
    </div>
  );
}
