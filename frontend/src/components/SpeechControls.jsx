import { Gauge, Pause, Play, Square, Volume2 } from "lucide-react";

const SPEECH_RATES = [
  { value: 0.75, label: "0.75x" },
  { value: 1.0, label: "1.0x" },
  { value: 1.25, label: "1.25x" },
  { value: 1.5, label: "1.5x" },
];

/**
 * Global Text-to-Speech playback controls (Play, Pause, Resume, Stop, Rate, Citations toggle).
 */
export default function SpeechControls({
  isSupported,
  status,
  rate,
  onRateChange,
  includeCitations,
  onToggleCitations,
  hasPlayableResponse,
  onPlayLatest,
  onPause,
  onResume,
  onStop,
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#F5F7FA] px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#123B65]">
          <Volume2 className="h-4 w-4 text-[#0F9D91]" />
          <span>Audio Playback:</span>
        </span>

        {status === "idle" && (
          <button
            type="button"
            disabled={!isSupported || !hasPlayableResponse}
            onClick={onPlayLatest}
            aria-label="Play latest AI response"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F9D91] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0b7d73] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Play Latest</span>
          </button>
        )}

        {status === "speaking" && (
          <button
            type="button"
            onClick={onPause}
            aria-label="Pause speech playback"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#123B65] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0c2744]"
          >
            <Pause className="h-3.5 w-3.5" />
            <span>Pause</span>
          </button>
        )}

        {status === "paused" && (
          <button
            type="button"
            onClick={onResume}
            aria-label="Resume speech playback"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F9D91] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0b7d73]"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Resume</span>
          </button>
        )}

        {(status === "speaking" || status === "paused") && (
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop speech playback"
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
          >
            <Square className="h-3 w-3 fill-current" />
            <span>Stop</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
          <input
            type="checkbox"
            checked={includeCitations}
            onChange={(e) => onToggleCitations(e.target.checked)}
            className="rounded border-slate-300 text-[#0F9D91] focus:ring-[#0F9D91]"
          />
          <span>Speak citations</span>
        </label>

        <label className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
          <Gauge className="h-3.5 w-3.5 text-[#0F9D91]" />
          <span className="sr-only">Speech speed</span>
          <select
            value={rate}
            onChange={(e) => onRateChange(Number(e.target.value))}
            aria-label="Speech playback rate"
            className="bg-transparent text-xs font-semibold text-[#123B65] focus:outline-none"
          >
            {SPEECH_RATES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
