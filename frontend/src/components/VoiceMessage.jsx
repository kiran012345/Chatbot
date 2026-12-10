import {
  Bot,
  ExternalLink,
  FileText,
  Pause,
  Play,
  ShieldCheck,
  ShieldQuestion,
  Square,
  User,
  Volume2,
} from "lucide-react";
import { getDocumentViewUrl } from "../services/documentService";

/**
 * Conversation message bubble for Voice Assistant with inline TTS playback & RAG citations.
 */
export default function VoiceMessage({
  message,
  speechStatus,
  isCurrentSpeaking,
  speechSupported,
  onPlay,
  onPause,
  onResume,
  onStop,
}) {
  const isUser = message.role === "user";
  const hasSources = Array.isArray(message.sources) && message.sources.length > 0;
  const showGroundingBadge =
    !isUser && !message.isWelcome && typeof message.ragUsed === "boolean";

  return (
    <div className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F9D91]/15 text-[#0F9D91]">
          <Bot className="h-5 w-5" />
        </div>
      )}

      <div
        className={`max-w-[88%] rounded-2xl px-4 py-3 sm:max-w-[78%] ${
          isUser
            ? "bg-[#123B65] text-white shadow-xs"
            : "border border-slate-200 bg-white text-slate-800 shadow-xs"
        }`}
      >
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-xs font-semibold ${
                isUser ? "text-teal-200" : "text-[#123B65]"
              }`}
            >
              {isUser ? (message.inputMode === "voice" ? "You (Voice)" : "You") : "Cooperative Connect AI"}
            </span>

            {showGroundingBadge && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  message.ragUsed
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                    : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                }`}
              >
                {message.ragUsed ? (
                  <>
                    <ShieldCheck className="h-3 w-3" />
                    Document Grounded
                  </>
                ) : (
                  <>
                    <ShieldQuestion className="h-3 w-3" />
                    No Document Match
                  </>
                )}
              </span>
            )}

            {message.languageLabel && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  isUser
                    ? "bg-white/15 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {message.languageLabel}
              </span>
            )}
          </div>

          {/* Speaker Controls on AI Response */}
          {!isUser && speechSupported && (
            <div className="flex items-center gap-1">
              {!isCurrentSpeaking ? (
                <button
                  type="button"
                  onClick={() => onPlay(message)}
                  aria-label="Listen to response"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#F5F7FA] px-2 py-1 text-[11px] font-semibold text-[#123B65] transition hover:border-[#0F9D91] hover:text-[#0F9D91]"
                >
                  <Volume2 className="h-3.5 w-3.5 text-[#0F9D91]" />
                  <span>Listen</span>
                </button>
              ) : (
                <>
                  {speechStatus === "speaking" ? (
                    <button
                      type="button"
                      onClick={onPause}
                      aria-label="Pause response audio"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#123B65] px-2 py-1 text-[11px] font-semibold text-white"
                    >
                      <Pause className="h-3 w-3" />
                      <span>Pause</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onResume}
                      aria-label="Resume response audio"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0F9D91] px-2 py-1 text-[11px] font-semibold text-white"
                    >
                      <Play className="h-3 w-3" />
                      <span>Resume</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onStop}
                    aria-label="Stop response audio"
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700"
                  >
                    <Square className="h-2.5 w-2.5 fill-current" />
                    <span>Stop</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <p className="whitespace-pre-line text-sm leading-relaxed">
          {message.content}
        </p>

        {!isUser && hasSources && (
          <div className="mt-3 rounded-xl border border-slate-200 bg-[#F5F7FA] p-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#123B65]">
              Sources
            </p>
            <div className="flex flex-wrap gap-2">
              {message.sources.map((source) => (
                <a
                  key={`${source.document_id}-p${source.page}`}
                  href={getDocumentViewUrl(source.document_id, source.page)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#123B65] transition hover:border-[#0F9D91] hover:text-[#0F9D91]"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0 text-[#0F9D91]" />
                  <span>{source.document_name}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                    Page {source.page}
                  </span>
                  <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
              ))}
            </div>
          </div>
        )}

        {message.timestamp && (
          <p
            className={`mt-1.5 text-[10px] ${
              isUser ? "text-slate-300" : "text-slate-400"
            }`}
          >
            {message.timestamp}
          </p>
        )}
      </div>

      {isUser && (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#123B65] text-white">
          <User className="h-4 w-4" />
        </div>
      )}
    </div>
  );
}
