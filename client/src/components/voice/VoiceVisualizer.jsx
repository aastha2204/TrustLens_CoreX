import { useEffect, useRef, useState } from "react";
import { Activity, AudioWaveform } from "lucide-react";

const BAR_COUNT = 48;

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * Real Web Audio API visualizer:
 * - Decodes uploaded audio buffer for an authentic seekable waveform.
 * - Attaches an AnalyserNode to the <audio> element for live frequency spectrum & RMS signal level.
 */
export function VoiceVisualizer({
  file,
  audioRef,
  isPlaying,
  currentTime,
  duration,
  onSeek,
  onLevelChange,
}) {
  const waveformCanvasRef = useRef(null);
  const spectrumCanvasRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceNodeRef = useRef(null);
  const connectedElRef = useRef(null);
  const rafRef = useRef(null);

  const [peaks, setPeaks] = useState([]);
  const [decodeError, setDecodeError] = useState(false);
  const [bands, setBands] = useState([0, 0, 0, 0]);

  // 1. Decode real PCM waveform peaks from the uploaded file
  useEffect(() => {
    if (!file) {
      setPeaks([]);
      setDecodeError(false);
      return;
    }

    let cancelled = false;
    const decode = async () => {
      try {
        setDecodeError(false);
        const arrayBuffer = await file.arrayBuffer();
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) {
          setDecodeError(true);
          return;
        }
        const tempCtx = new Ctx();
        const decoded = await tempCtx.decodeAudioData(arrayBuffer);
        const channel = decoded.getChannelData(0);
        const bucketCount = 110;
        const blockSize = Math.max(1, Math.floor(channel.length / bucketCount));
        const computed = [];
        let maxPeak = 0.01;
        for (let i = 0; i < bucketCount; i++) {
          let sum = 0;
          const start = i * blockSize;
          const end = Math.min(channel.length, start + blockSize);
          for (let j = start; j < end; j++) {
            const v = Math.abs(channel[j]);
            if (v > sum) sum = v;
          }
          computed.push(sum);
          if (sum > maxPeak) maxPeak = sum;
        }
        await tempCtx.close().catch(() => {});
        if (!cancelled) {
          setPeaks(computed.map((p) => Math.max(0.06, p / maxPeak)));
        }
      } catch {
        if (!cancelled) {
          setDecodeError(true);
          setPeaks([]);
        }
      }
    };

    decode();
    return () => {
      cancelled = true;
    };
  }, [file]);

  // 2. Render seekable waveform canvas
  useEffect(() => {
    const canvas = waveformCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0) return;

    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const w = rect.width;
    const h = rect.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle centerline
    ctx.strokeStyle = "rgba(94, 234, 212, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    const progress = duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;
    const cursorX = progress * w;

    if (peaks.length > 0) {
      const gap = 2;
      const barW = Math.max(1.5, (w - gap * (peaks.length - 1)) / peaks.length);
      peaks.forEach((p, idx) => {
        const x = idx * (barW + gap);
        const bh = Math.max(4, p * (h - 14));
        const y = (h - bh) / 2;
        const played = x + barW <= cursorX;

        if (played) {
          const grad = ctx.createLinearGradient(0, y, 0, y + bh);
          grad.addColorStop(0, "#22D3EE");
          grad.addColorStop(1, "#0D9488");
          ctx.fillStyle = grad;
        } else {
          ctx.fillStyle = "rgba(148, 163, 184, 0.34)";
        }
        ctx.beginPath();
        ctx.roundRect(x, y, barW, bh, 2);
        ctx.fill();
      });
    }

    // Playback cursor
    if (duration > 0) {
      ctx.strokeStyle = "#5EEAD4";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cursorX, 4);
      ctx.lineTo(cursorX, h - 4);
      ctx.stroke();
    }
  }, [peaks, currentTime, duration]);

  // 3. Connect Web Audio AnalyserNode for live frequency spectrum & RMS level
  useEffect(() => {
    const el = audioRef?.current;
    if (!el || !isPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (!isPlaying && onLevelChange) onLevelChange(0);
      if (!isPlaying) setBands([0, 0, 0, 0]);
      return;
    }

    const ensureGraph = async () => {
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new Ctx();
        }
        if (audioCtxRef.current.state === "suspended") {
          await audioCtxRef.current.resume();
        }
        if (!sourceNodeRef.current || connectedElRef.current !== el) {
          sourceNodeRef.current = audioCtxRef.current.createMediaElementSource(el);
          analyserRef.current = audioCtxRef.current.createAnalyser();
          analyserRef.current.fftSize = 256;
          analyserRef.current.smoothingTimeConstant = 0.78;
          sourceNodeRef.current.connect(analyserRef.current);
          analyserRef.current.connect(audioCtxRef.current.destination);
          connectedElRef.current = el;
        }
      } catch {
        // Ignore if already attached or browser blocked Web Audio
      }
    };

    ensureGraph();

    const freqData = new Uint8Array(128);
    const timeData = new Uint8Array(256);

    const tick = () => {
      const analyser = analyserRef.current;
      const canvas = spectrumCanvasRef.current;

      if (analyser && canvas) {
        analyser.getByteFrequencyData(freqData);
        analyser.getByteTimeDomainData(timeData);

        // Real RMS amplitude -> signal level 0..100
        let sq = 0;
        for (let i = 0; i < timeData.length; i++) {
          const norm = (timeData[i] - 128) / 128;
          sq += norm * norm;
        }
        const rms = Math.sqrt(sq / timeData.length);
        const level = Math.min(100, Math.round(rms * 240));
        if (onLevelChange) onLevelChange(level);

        // 4 frequency bands (Bass, Voice, Clarity, High)
        const avg = (a, b) => {
          let sum = 0;
          for (let i = a; i < b; i++) sum += freqData[i] || 0;
          return Math.round(((sum / Math.max(1, b - a)) / 255) * 100);
        };
        setBands([avg(1, 5), avg(5, 24), avg(24, 56), avg(56, 110)]);

        // Draw spectrum bars
        const ctx = canvas.getContext("2d");
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        if (rect.width > 0) {
          canvas.width = Math.round(rect.width * dpr);
          canvas.height = Math.round(rect.height * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          const w = rect.width;
          const h = rect.height;
          ctx.clearRect(0, 0, w, h);

          const gap = 3;
          const barW = Math.max(2, (w - gap * (BAR_COUNT - 1)) / BAR_COUNT);
          for (let i = 0; i < BAR_COUNT; i++) {
            const bin = Math.min(freqData.length - 1, Math.floor((i / BAR_COUNT) * 96));
            const val = (freqData[bin] || 0) / 255;
            const bh = Math.max(3, val * (h - 8));
            const x = i * (barW + gap);
            const y = h - bh;

            const grad = ctx.createLinearGradient(0, y, 0, h);
            grad.addColorStop(0, "#22D3EE");
            grad.addColorStop(0.55, "#14B8A6");
            grad.addColorStop(1, "rgba(15, 118, 110, 0.35)");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.roundRect(x, y, barW, bh, 2);
            ctx.fill();
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [audioRef, isPlaying, onLevelChange]);

  const handleWaveformClick = (e) => {
    if (!duration || !onSeek) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    onSeek(ratio * duration);
  };

  const bandLabels = [
    { label: "60–250Hz", name: "Low", value: bands[0] },
    { label: "250–2kHz", name: "Voice", value: bands[1] },
    { label: "2–6kHz", name: "Clarity", value: bands[2] },
    { label: "6–16kHz", name: "High", value: bands[3] },
  ];

  return (
    <div className="space-y-4">
      {/* Live Frequency Spectrum */}
      <div className="rounded-xl border border-teal-500/25 bg-[#0B1220] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.14em] text-teal-300/80">
          <span className="inline-flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5 text-cyan-400" />
            Frequency Spectrum
          </span>
          <span className={isPlaying ? "text-cyan-300" : "text-slate-500"}>
            {isPlaying ? "LIVE" : "IDLE — PRESS PLAY"}
          </span>
        </div>

        <div className="relative h-24 w-full rounded-lg bg-[#080E1A] border border-white/5 overflow-hidden">
          <div
            className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(45,212,191,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(45,212,191,0.18) 1px, transparent 1px)",
              backgroundSize: "24px 20px",
            }}
          />
          <canvas ref={spectrumCanvasRef} className="relative z-10 w-full h-full block" />
          {!isPlaying && (
            <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
              <span className="font-mono text-[10px] text-slate-400/90 bg-[#0B1220]/80 px-2.5 py-1 rounded-full border border-white/10">
                Play audio to stream live frequencies
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-4 gap-2 pt-0.5">
          {bandLabels.map((b) => (
            <div key={b.name} className="space-y-1">
              <div className="flex items-center justify-between font-mono text-[9.5px] text-slate-400">
                <span>{b.name}</span>
                <span className="text-teal-300 tabular-nums">{b.value}%</span>
              </div>
              <div className="h-1 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-teal-500 to-cyan-400 transition-[width] duration-75"
                  style={{ width: `${b.value}%` }}
                />
              </div>
              <span className="block font-mono text-[9px] text-slate-500">{b.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Decoded Seekable Waveform */}
      <div className="rounded-xl border border-white/10 bg-[#0B1220] p-3.5 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
          <span className="inline-flex items-center gap-1.5 uppercase tracking-[0.12em]">
            <AudioWaveform className="h-3.5 w-3.5 text-teal-400" />
            Waveform · click to seek
          </span>
          <span className="tabular-nums text-slate-300">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
        </div>

        {decodeError ? (
          <p className="text-[11px] text-slate-400 py-5 text-center">
            Waveform preview unavailable for this codec — playback &amp; analysis still work.
          </p>
        ) : (
          <canvas
            ref={waveformCanvasRef}
            onClick={handleWaveformClick}
            className="w-full h-16 block cursor-pointer"
            role="slider"
            aria-label="Audio waveform seek bar"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration || 0)}
            aria-valuenow={Math.round(currentTime || 0)}
            tabIndex={0}
          />
        )}
      </div>
    </div>
  );
}
