import { Loader2, Mic, Radio } from "lucide-react";

/**
 * Visible status badge and animated indicator for listening/processing states.
 */
export default function RecordingIndicator({
  isListening,
  isProcessing,
  recognitionLocale,
}) {
  if (isProcessing) {
    return (
      <div
        role="status"
        className="inline-flex items-center gap-2 rounded-full bg-[#123B65]/10 px-3.5 py-1.5 text-xs font-semibold text-[#123B65]"
      >
        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0F9D91]" />
        <span>Processing with Gemini AI &amp; RAG...</span>
      </div>
    );
  }

  if (isListening) {
    return (
      <div
        role="status"
        className="inline-flex items-center gap-2.5 rounded-full bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200"
      >
        <Radio className="h-3.5 w-3.5 animate-pulse text-rose-600" />
        <span>Listening ({recognitionLocale}) — Speak now...</span>
        <span className="flex items-end gap-0.5" aria-hidden="true">
          <span className="h-2.5 w-0.5 animate-bounce rounded-full bg-rose-500 [animation-delay:-0.3s]" />
          <span className="h-3.5 w-0.5 animate-bounce rounded-full bg-rose-500 [animation-delay:-0.15s]" />
          <span className="h-2 w-0.5 animate-bounce rounded-full bg-rose-500" />
        </span>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-medium text-slate-600">
      <Mic className="h-3.5 w-3.5 text-[#0F9D91]" />
      <span>Ready ({recognitionLocale}) — Click microphone to speak</span>
    </div>
  );
}
