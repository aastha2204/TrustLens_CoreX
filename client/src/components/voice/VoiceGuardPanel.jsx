import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Globe,
  Mic,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "../ui/Button.jsx";
import { VoiceVisualizer } from "./VoiceVisualizer.jsx";
import { VoiceAnalysisMeter } from "./VoiceAnalysisMeter.jsx";
import { cn } from "../../lib/cn.js";

const AUDIO_EXTENSIONS = [".mp3", ".wav", ".m4a"];
const AUDIO_MIME_ALLOW = [
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/mp4",
  "audio/x-m4a",
  "audio/m4a",
  "audio/aac",
];

const LANGUAGES = [
  { key: "auto", label: "Auto Detect" },
  { key: "english", label: "English" },
  { key: "hindi", label: "Hindi" },
  { key: "hinglish", label: "Hinglish" },
];

function fmtTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
}

export function VoiceGuardPanel({
  maxUploadMb = 12,
  geminiConfigured = null,
  submitting = false,
  error = "",
  onAnalyze,
}) {
  const inputRef = useRef(null);
  const audioRef = useRef(null);

  const [audioFile, setAudioFile] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [language, setLanguage] = useState("auto");
  const [dragActive, setDragActive] = useState(false);
  const [localError, setLocalError] = useState("");

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [signalLevel, setSignalLevel] = useState(0);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const acceptAudio = (file) => {
    if (!file) return;
    setLocalError("");

    const lowerName = (file.name || "").toLowerCase();
    const extOk = AUDIO_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    const mimeOk = AUDIO_MIME_ALLOW.includes(file.type);
    if (!extOk && !mimeOk) {
      setLocalError("Unsupported audio format. Upload MP3, WAV, or M4A.");
      return;
    }

    if (file.size > maxUploadMb * 1024 * 1024) {
      setLocalError(`Audio file exceeds the ${maxUploadMb} MB limit.`);
      return;
    }

    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioFile(file);
    setAudioUrl(URL.createObjectURL(file));
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setSignalLevel(0);
  };

  const removeAudio = () => {
    if (audioRef.current) audioRef.current.pause();
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioFile(null);
    setAudioUrl(null);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setSignalLevel(0);
    setLocalError("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (isPlaying) {
      el.pause();
    } else {
      el.play().catch(() => {
        setLocalError("Could not start audio playback in this browser.");
      });
    }
  };

  const handleSeek = (sec) => {
    if (audioRef.current) {
      audioRef.current.currentTime = sec;
      setCurrentTime(sec);
    }
  };

  const handleSubmit = () => {
    if (!audioFile) {
      setLocalError("Upload an MP3, WAV, or M4A recording first.");
      return;
    }
    if (audioRef.current) audioRef.current.pause();
    onAnalyze({ file: audioFile, language });
  };

  const shownError = localError || error;
  const meterStatus = submitting
    ? "Analysing"
    : isPlaying
    ? "Monitoring"
    : audioFile
    ? "Ready"
    : "Standby";

  return (
    <div className="relative rounded-2xl border border-teal-500/25 bg-[#0F172A] text-white p-5 sm:p-6 shadow-[0_10px_34px_-12px_rgba(13,148,136,0.35)] overflow-hidden space-y-5">
      {/* Subtle technical background grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #5EEAD4 1px, transparent 1px), linear-gradient(to bottom, #5EEAD4 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      {/* VoiceGuard Header */}
      <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500/25 to-cyan-500/15 border border-teal-400/35 text-cyan-300">
            <Mic className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-white flex items-center gap-2">
              VoiceGuard
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/15 border border-teal-400/30 px-2 py-0.5 font-mono text-[10px] font-medium text-teal-200">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                Audio AI
              </span>
            </h2>
            <p className="text-xs text-slate-300/90 italic">
              AI-powered voice scam investigation
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-teal-400" />
          Spoken content only · not voice-clone detection
        </span>
      </div>

      {/* Honest AI transcription warning */}
      {geminiConfigured === false && (
        <div className="relative flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>
            <span className="font-mono">GEMINI_API_KEY</span> is not set — audio upload &amp; hash will run, but speech transcription will be skipped.
          </span>
        </div>
      )}

      {shownError && (
        <div
          role="alert"
          className="relative flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{shownError}</span>
        </div>
      )}

      {/* Hidden reusable file input */}
      <input
        ref={inputRef}
        type="file"
        accept=".mp3,.wav,.m4a,audio/mpeg,audio/wav,audio/mp4,audio/x-m4a"
        className="hidden"
        onChange={(e) => acceptAudio(e.target.files?.[0])}
      />

      {!audioFile ? (
        /* Upload Zone */
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            acceptAudio(e.dataTransfer.files?.[0]);
          }}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={cn(
            "relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-all cursor-pointer",
            dragActive
              ? "border-cyan-400 bg-teal-500/15"
              : "border-teal-400/30 bg-[#0B1220]/90 hover:border-cyan-400/70 hover:bg-[#0B1220]"
          )}
        >
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500/20 to-cyan-500/15 border border-teal-400/35 text-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.18)]">
            <Mic className="h-6 w-6" />
          </span>
          <p className="mt-4 text-sm font-semibold text-white">
            Drop a suspicious call recording or voice note
          </p>
          <p className="mt-1 font-mono text-[11px] text-slate-400">
            MP3 · WAV · M4A · max {maxUploadMb} MB
          </p>
          <Button
            type="button"
            variant="primary"
            size="sm"
            pill
            leftIcon={<Upload className="h-3.5 w-3.5" />}
            className="mt-4 bg-teal-600 hover:bg-teal-500 text-white"
            onClick={(e) => {
              e.stopPropagation();
              inputRef.current?.click();
            }}
          >
            Choose Audio
          </Button>
        </div>
      ) : (
        /* Live Audio Analysis Workstation */
        <div className="relative space-y-4">
          <audio
            ref={audioRef}
            src={audioUrl}
            preload="metadata"
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => setIsPlaying(false)}
          />

          {/* Loaded File & Player Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B1220] px-4 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? "Pause audio" : "Play audio"}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-cyan-500 text-slate-950 hover:opacity-90 transition-opacity shadow-[0_0_16px_rgba(34,211,238,0.28)]"
              >
                {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current ml-0.5" />}
              </button>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">{audioFile.name}</p>
                <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                  {fmtTime(currentTime)} / {fmtTime(duration)} · {(audioFile.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/10 transition-colors"
              >
                <RefreshCw className="h-3 w-3" />
                Replace
              </button>
              <button
                type="button"
                onClick={removeAudio}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-400/25 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-200 hover:bg-rose-500/20 transition-colors"
              >
                <Trash2 className="h-3 w-3" />
                Remove
              </button>
            </div>
          </div>

          {/* Spectrum + Waveform + Signal Meter */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-9">
              <VoiceVisualizer
                file={audioFile}
                audioRef={audioRef}
                isPlaying={isPlaying}
                currentTime={currentTime}
                duration={duration}
                onSeek={handleSeek}
                onLevelChange={setSignalLevel}
              />
            </div>
            <div className="lg:col-span-3">
              <VoiceAnalysisMeter level={signalLevel} status={meterStatus} />
            </div>
          </div>
        </div>
      )}

      {/* Language Selector + Glowing Analyse CTA */}
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-white/10">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-slate-400 mr-1">
            <Globe className="h-3.5 w-3.5 text-teal-400" />
            Language:
          </span>
          {LANGUAGES.map((lang) => (
            <button
              key={lang.key}
              type="button"
              onClick={() => setLanguage(lang.key)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                language === lang.key
                  ? "border-cyan-400/70 bg-teal-500/25 text-cyan-200"
                  : "border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
              )}
            >
              {lang.label}
            </button>
          ))}
        </div>

        <Button
          type="button"
          size="lg"
          loading={submitting}
          disabled={!audioFile || submitting}
          leftIcon={<Sparkles className="h-4 w-4" />}
          onClick={handleSubmit}
          className="shrink-0 bg-gradient-to-r from-teal-500 to-cyan-500 text-slate-950 font-semibold hover:opacity-95 shadow-[0_0_24px_rgba(34,211,238,0.3)] border-0 disabled:shadow-none"
        >
          Analyse Voice Recording
        </Button>
      </div>
    </div>
  );
}
