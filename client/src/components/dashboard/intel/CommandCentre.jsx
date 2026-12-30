import { ThreatRadar } from "./ThreatRadar.jsx";
import { RiskPulse } from "./RiskPulse.jsx";
import { ScamOfTheDay } from "./ScamOfTheDay.jsx";
import { RecentThreatMap } from "./RecentThreatMap.jsx";

/**
 * Light-integrated Threat Intelligence section sitting directly on TrustLens's
 * warm off-white Dashboard canvas (dark navy reserved only for radar/map viewports).
 */
export function CommandCentre({ timeline = [], loading = false }) {
  return (
    <section
      aria-label="Threat Intelligence"
      className="space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-brand" />
          <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-ink-secondary">
            Threat Intelligence
          </h2>
        </div>
        <span className="font-mono text-[10.5px] text-ink-subtle">
          Based on your real investigation records
        </span>
      </div>

      {/* Hero Row: Large Floating Circular Threat Radar + Highlighted Scam of the Day */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch pt-1">
        <div className="lg:col-span-6 flex items-center justify-center">
          <ThreatRadar timeline={timeline} loading={loading} />
        </div>
        <div className="lg:col-span-6">
          <ScamOfTheDay />
        </div>
      </div>

      {/* Intelligence Row: Risk Pulse + Interactive India Threat Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch pt-1">
        <div className="lg:col-span-5">
          <RiskPulse timeline={timeline} loading={loading} />
        </div>
        <div className="lg:col-span-7">
          <RecentThreatMap />
        </div>
      </div>
    </section>
  );
}
