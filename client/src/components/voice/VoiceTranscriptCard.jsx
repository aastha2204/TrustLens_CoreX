import { useState } from "react";
import { AlertTriangle, Globe, Info, Mic } from "lucide-react";
import { Badge } from "../ui/Badge.jsx";
import { Card, CardContent } from "../ui/Card.jsx";
import { cn } from "../../lib/cn.js";

const TACTIC_META = {
  otp_pin: { label: "OTP / PIN", cls: "border-risk-critical-border bg-risk-critical-bg text-risk-critical" },
  urgent_payment: { label: "Payment Demand", cls: "border-risk-critical-border bg-risk-critical-bg text-risk-critical" },
  impersonation: { label: "Impersonation", cls: "border-risk-high-border bg-risk-high-bg text-risk-high" },
  threat_pressure: { label: "Threat / Urgency", cls: "border-risk-high-border bg-risk-high-bg text-risk-high" },
  personal_info: { label: "Personal Info", cls: "border-risk-moderate-border bg-risk-moderate-bg text-risk-moderate" },
  reward_lure: { label: "Fake Offer", cls: "border-risk-moderate-border bg-risk-moderate-bg text-risk-moderate" },
  suspicious_link: { label: "Suspicious Link", cls: "border-risk-high-border bg-risk-high-bg text-risk-high" },
  none: { label: "Normal", cls: "" },
};

function fmtSec(val) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return null;
  const s = Math.max(0, Math.floor(Number(val)));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function VoiceTranscriptCard({ voiceData }) {
  const [selectedIdx, setSelectedIdx] = useState(null);
  if (!voiceData) return null;

  const segments = voiceData.transcript || [];
  const unavailable = voiceData.transcriptionMode !== "live";

  return (
    <Card>
      <CardContent className="pt-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Mic className="h-4 w-4 text-brand" />
            <h3 className="text-sm font-semibold text-ink">VoiceGuard Transcript</h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {voiceData.detectedLanguage && (
              <Badge variant="outline" mono size="xs" icon={<Globe className="h-3 w-3" />}>
                {voiceData.detectedLanguage}
              </Badge>
            )}
            <Badge variant={unavailable ? "moderate" : "brand"} size="xs" mono>
              {unavailable ? "Transcription Unavailable" : `${segments.length} segments`}
            </Badge>
          </div>
        </div>

        {unavailable ? (
          <div className="flex items-start gap-2 rounded-xl border border-risk-moderate-border bg-risk-moderate-bg px-3.5 py-2.5 text-xs text-risk-moderate">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{voiceData.transcriptionNote || "Speech transcription could not run for this audio."}</span>
          </div>
        ) : segments.length === 0 ? (
          <p className="text-xs text-ink-muted py-2">
            No intelligible speech was transcribed from this recording.
          </p>
        ) : (
          <ul className="space-y-2">
            {segments.map((seg, idx) => {
              const isSelected = selectedIdx === idx;
              const ts = fmtSec(seg.startSec);
              const tactic = TACTIC_META[seg.tactic] || TACTIC_META.none;

              return (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => setSelectedIdx(isSelected ? null : idx)}
                    className={cn(
                      "w-full text-left rounded-xl border px-3.5 py-2.5 transition-colors space-y-1.5",
                      seg.suspicious
                        ? tactic.cls
                        : "border-border bg-surface-subtle/40 hover:bg-surface-subtle text-ink-secondary",
                      isSelected && "ring-2 ring-brand/40"
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono">
                      <span className="font-semibold opacity-80">
                        {seg.speaker || "Speaker"}
                        {ts ? ` · ${ts}` : ""}
                      </span>
                      {seg.suspicious && (
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <AlertTriangle className="h-3 w-3" />
                          {tactic.label}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm leading-snug text-ink">{seg.text}</p>
                    {seg.suspicious && seg.explanation && isSelected && (
                      <p className="text-xs text-ink-secondary border-t border-current/15 pt-1.5">
                        {seg.explanation}
                      </p>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <p className="text-[11px] text-ink-subtle">
          Checks spoken content and manipulation tactics only — does not detect cloned or AI-generated voices.
        </p>
      </CardContent>
    </Card>
  );
}
