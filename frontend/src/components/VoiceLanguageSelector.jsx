import { CheckCircle2, Globe, AlertTriangle } from "lucide-react";
import {
  getLanguageOption,
  LANGUAGE_OPTIONS,
  VOICE_SUPPORTED_LANGUAGES,
} from "../config/languages";

/**
 * Voice language selector displaying native names, speech locale codes,
 * and live browser voice availability checks.
 */
export default function VoiceLanguageSelector({
  selectedLanguage,
  onChange,
  voiceAvailability = {},
  speechRecognitionSupported = true,
}) {
  const activeConfig = getLanguageOption(selectedLanguage);
  const activeAvailability =
    selectedLanguage === "auto"
      ? voiceAvailability.en
      : voiceAvailability[selectedLanguage];

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-[#0F9D91]" />
          <span className="text-xs font-bold text-[#123B65]">
            Voice &amp; Response Language
          </span>
        </div>

        <select
          value={selectedLanguage}
          onChange={(e) => onChange(e.target.value)}
          aria-label="Select voice assistant language"
          className="rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-1.5 text-xs font-semibold text-[#123B65] focus:border-[#0F9D91] focus:outline-none"
        >
          {LANGUAGE_OPTIONS.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.code === "auto"
                ? "Auto-Detect (Text) / en-IN (Mic)"
                : `${lang.nativeName} (${lang.displayName} • ${lang.speechRecognitionLang})`}
            </option>
          ))}
        </select>
      </div>

      {/* Auto mode clarity note */}
      {selectedLanguage === "auto" ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-[11px] text-amber-900">
          <strong>Auto Mode:</strong> Browser speech recognition listens in default{" "}
          <code>en-IN</code>; select your spoken language manually if speaking Telugu,
          Hindi, Tamil, Kannada, or Malayalam. Recognized text is still processed
          through automatic language detection.
        </p>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
          <span>
            Selected: <strong>{activeConfig.nativeName}</strong> ({activeConfig.displayName}) —
            Mic locale: <code>{activeConfig.speechRecognitionLang}</code>
          </span>

          {activeAvailability?.available ? (
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Browser TTS voice ready ({activeAvailability.voiceName})
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 font-medium text-amber-700">
              <AlertTriangle className="h-3.5 w-3.5" />
              No {activeConfig.speechSynthesisLang} TTS voice installed on this device
            </span>
          )}
        </div>
      )}

      {/* Real Browser Voice Availability Strip across all 6 languages */}
      <div className="border-t border-slate-100 pt-2.5">
        <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Device Browser Voice Availability ({speechRecognitionSupported ? "Mic API Ready" : "Mic API Unsupported"})
        </p>
        <div className="flex flex-wrap gap-1.5">
          {VOICE_SUPPORTED_LANGUAGES.map((lang) => {
            const avail = voiceAvailability[lang.code]?.available;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => onChange(lang.code)}
                title={
                  avail
                    ? `Click to select ${lang.displayName} (TTS voice available)`
                    : `Click to select ${lang.displayName} (TTS voice not detected on this device)`
                }
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                  selectedLanguage === lang.code
                    ? "bg-[#123B65] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    avail ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                <span>{lang.nativeName}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
