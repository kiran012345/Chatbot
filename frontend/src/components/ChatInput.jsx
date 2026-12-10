import { Loader2, Mic, Square, Send } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition";

export default function ChatInput({
  value,
  onChange,
  onSubmit,
  disabled = false,
  loading = false,
  placeholder = "Ask about cooperative laws, farmer schemes, PMFBY, or grievances...",
  variant = "light",
}) {
  const { currentLanguageConfig } = useAppContext();
  const recognition = useSpeechRecognition();

  const isHero = variant === "hero";
  const canSubmit = Boolean(value.trim()) && !disabled && !loading;

  const submitIfValid = () => {
    if (!canSubmit) return;
    if (recognition.isListening) {
      recognition.stopListening();
    }
    onSubmit(value.trim());
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitIfValid();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitIfValid();
    }
  };

  const handleMicClick = () => {
    if (recognition.isListening) {
      recognition.stopListening();
      return;
    }
    recognition.startListening({
      lang: currentLanguageConfig.speechRecognitionLang,
      onInterimTranscript: (interim) => onChange(interim),
      onFinalTranscript: (finalText) => onChange(finalText),
    });
  };

  return (
    <div className="space-y-2">
      <form
        onSubmit={handleSubmit}
        className={`flex items-end gap-2 rounded-2xl border p-1.5 transition ${
          isHero
            ? "border-white/25 bg-white shadow-md focus-within:ring-2 focus-within:ring-[#0F9D91]"
            : "border-slate-200 bg-white shadow-xs focus-within:border-[#0F9D91] focus-within:ring-2 focus-within:ring-[#0F9D91]/20"
        }`}
      >
        <textarea
          rows={1}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            recognition.isListening
              ? `Listening (${currentLanguageConfig.speechRecognitionLang})...`
              : placeholder
          }
          aria-label="Chat message input"
          className="max-h-32 min-h-[40px] min-w-0 flex-1 resize-none bg-transparent px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none disabled:opacity-60"
        />

        <button
          type="button"
          onClick={handleMicClick}
          disabled={disabled}
          title={
            recognition.isListening
              ? "Stop voice recording"
              : `Speak (${currentLanguageConfig.speechRecognitionLang})`
          }
          aria-label={
            recognition.isListening
              ? "Stop voice recording"
              : "Start voice input"
          }
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
            recognition.isListening
              ? "animate-pulse bg-rose-600 text-white hover:bg-rose-700"
              : "text-slate-500 hover:bg-slate-100 hover:text-[#123B65]"
          }`}
        >
          {recognition.isListening ? (
            <Square className="h-3.5 w-3.5 fill-current" />
          ) : (
            <Mic className="h-4 w-4" />
          )}
        </button>

        <button
          type="submit"
          disabled={!canSubmit}
          aria-label="Send message"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#0F9D91] px-4 text-sm font-semibold text-white transition hover:bg-[#0b7d73] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          <span className="hidden sm:inline">
            {loading ? "Sending" : "Send"}
          </span>
        </button>
      </form>

      {recognition.error && (
        <p
          role="status"
          className={`text-xs font-medium ${
            isHero ? "text-amber-200" : "text-rose-700"
          }`}
        >
          {recognition.error}
        </p>
      )}
    </div>
  );
}
