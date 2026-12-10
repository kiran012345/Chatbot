import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Lock,
  RotateCcw,
  Send,
  ShieldCheck,
  Square,
  X,
} from "lucide-react";
import {
  getLanguageNativeName,
  getLanguageOption,
} from "../config/languages";
import { useAppContext } from "../context/AppContext";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition";
import { useSpeechSynthesis } from "../hooks/useSpeechSynthesis";
import {
  checkVoiceBackendStatus,
  sendVoiceQuery,
  trackVoiceTelemetry,
} from "../services/voiceService";
import MicrophoneButton from "./MicrophoneButton";
import RecordingIndicator from "./RecordingIndicator";
import SpeechControls from "./SpeechControls";
import VoiceLanguageSelector from "./VoiceLanguageSelector";
import VoiceMessage from "./VoiceMessage";

const MAX_SESSION_HISTORY = 6;

function formatTime() {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function createVoiceWelcomeMessage(languageCode) {
  const cfg = getLanguageOption(languageCode);
  return {
    id: `voice-welcome-${languageCode}`,
    role: "assistant",
    isWelcome: true,
    languageCode: languageCode === "auto" ? "en" : languageCode,
    languageLabel: cfg.nativeName,
    timestamp: "Voice Ready",
    content: cfg.welcomeMessage,
    sources: [],
  };
}

export default function VoiceAssistant() {
  const { language, setLanguage, currentLanguageConfig } = useAppContext();

  const recognition = useSpeechRecognition();
  const speech = useSpeechSynthesis();

  const [messages, setMessages] = useState(() => [
    createVoiceWelcomeMessage(language),
  ]);
  const [draftText, setDraftText] = useState("");
  const [lastInputMode, setLastInputMode] = useState("text"); // "voice" | "text"
  const [isProcessing, setIsProcessing] = useState(false);
  const [apiError, setApiError] = useState("");
  const [backendStatus, setBackendStatus] = useState(null);
  const [conversationLanguage, setConversationLanguage] = useState(null);
  const [includeCitations, setIncludeCitations] = useState(false);

  const messagesRef = useRef(messages);
  const bottomRef = useRef(null);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    let active = true;
    checkVoiceBackendStatus()
      .then((data) => {
        if (active) setBackendStatus(data);
      })
      .catch(() => {
        if (active) setBackendStatus({ status: "offline", configured: false });
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].isWelcome) {
        return [createVoiceWelcomeMessage(language)];
      }
      return prev;
    });
    if (language !== "auto") {
      setConversationLanguage(language);
    }
  }, [language]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isProcessing]);

  useEffect(() => {
    if (recognition.error) {
      trackVoiceTelemetry({
        eventKind: "recognition",
        language: language === "auto" ? "en" : language,
        success: false,
      });
    }
  }, [recognition.error, language]);

  const handleStartRecording = () => {
    // Stop ongoing playback before listening
    speech.stop();
    setApiError("");
    recognition.startListening({
      lang: currentLanguageConfig.speechRecognitionLang,
      onInterimTranscript: (interim) => {
        setDraftText(interim);
        setLastInputMode("voice");
      },
      onFinalTranscript: (finalText) => {
        setDraftText(finalText);
        setLastInputMode("voice");
        trackVoiceTelemetry({
          eventKind: "recognition",
          language: language === "auto" ? "en" : language,
          success: true,
        });
      },
    });
  };

  const handleSubmitText = useCallback(
    async (overrideText = null, modeOverride = null) => {
      const textToSend = (overrideText ?? draftText).trim();
      if (!textToSend || isProcessing) return;

      if (recognition.isListening) {
        recognition.stopListening();
      }
      speech.stop();
      setApiError("");

      const recentHistory = messagesRef.current
        .filter((item) => !item.isWelcome)
        .slice(-MAX_SESSION_HISTORY)
        .map((item) => ({
          role: item.role,
          content: item.content,
        }));

      const userMsg = {
        id: `voice-user-${Date.now()}`,
        role: "user",
        inputMode: modeOverride || lastInputMode,
        languageLabel: currentLanguageConfig.nativeName,
        timestamp: formatTime(),
        content: textToSend,
      };

      setMessages((prev) => [...prev, userMsg]);
      if (overrideText === null) {
        setDraftText("");
      }
      setIsProcessing(true);

      try {
        const data = await sendVoiceQuery({
          message: textToSend,
          language,
          history: recentHistory,
          conversationLanguage:
            language === "auto" ? conversationLanguage : null,
          interactionMode: userMsg.inputMode === "voice" ? "voice" : "text",
        });

        const responseLangCode = data.response_language || "en";
        const detectedLangCode = data.detected_language || responseLangCode;
        if (language === "auto" && responseLangCode !== "unknown") {
          setConversationLanguage(responseLangCode);
        }

        const badge =
          language === "auto" && detectedLangCode !== "unknown"
            ? `Detected: ${getLanguageNativeName(detectedLangCode)}`
            : getLanguageNativeName(responseLangCode);

        const assistantMsg = {
          id: `voice-ai-${Date.now() + 1}`,
          role: "assistant",
          languageCode: responseLangCode,
          languageLabel: badge,
          timestamp: formatTime(),
          content: data.reply,
          sources: data.sources || [],
          ragUsed: Boolean(data.rag_used),
        };

        setMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        setApiError(
          err?.message || "Failed to receive an AI response. Please try again."
        );
      } finally {
        setIsProcessing(false);
        setLastInputMode("text");
      }
    },
    [
      conversationLanguage,
      currentLanguageConfig.nativeName,
      draftText,
      isProcessing,
      language,
      lastInputMode,
      recognition,
      speech,
    ]
  );

  const handleClearConversation = () => {
    speech.stop();
    if (recognition.isListening) {
      recognition.stopListening();
    }
    setMessages([createVoiceWelcomeMessage(language)]);
    setDraftText("");
    setApiError("");
    recognition.resetError();
    speech.clearNotice();
    setConversationLanguage(language === "auto" ? null : language);
  };

  const latestPlayableAssistant = [...messages]
    .reverse()
    .find((m) => m.role === "assistant" && !m.isWelcome) || messages[0];

  const handlePlayMessage = (msg) => {
    speech.speak({
      id: msg.id,
      text: msg.content,
      languageCode: msg.languageCode || (language === "auto" ? "en" : language),
      includeCitations,
      sources: msg.sources || [],
    });
  };

  return (
    <div className="space-y-5">
      {/* Header & Voice Language Selector */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-[#123B65] via-[#154575] to-[#0F9D91] p-6 text-white shadow-sm lg:col-span-5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-teal-100">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>
                Voice &amp; Text Assistant •{" "}
                {backendStatus?.status === "ready"
                  ? "Gemini Ready"
                  : backendStatus?.status === "unconfigured"
                    ? "API Key Missing"
                    : "Checking API"}
              </span>
            </div>
            <h2 className="mt-3 text-xl font-bold tracking-tight">
              Multilingual Voice Assistant
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-100/90">
              Speak in your preferred language, edit recognized text before
              sending, get RAG-grounded answers, and listen aloud.
            </p>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-white/10 p-3 text-[11px] text-teal-50">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Privacy: Microphone activates only when you click Start Recording.
              Audio is processed in-browser and is never saved permanently.
            </span>
          </div>
        </div>

        <div className="lg:col-span-7">
          <VoiceLanguageSelector
            selectedLanguage={language}
            onChange={setLanguage}
            voiceAvailability={speech.voiceAvailability}
            speechRecognitionSupported={recognition.isSupported}
          />
        </div>
      </div>

      {/* Errors & Notices */}
      {(recognition.error || apiError || speech.notice) && (
        <div className="space-y-2">
          {recognition.error && (
            <div
              role="alert"
              className="flex items-start justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <span>{recognition.error}</span>
              </div>
              <button
                type="button"
                onClick={recognition.resetError}
                aria-label="Dismiss microphone notice"
                className="rounded p-1 hover:bg-amber-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {apiError && (
            <div
              role="alert"
              className="flex items-start justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{apiError}</span>
              </div>
              <button
                type="button"
                onClick={() => setApiError("")}
                aria-label="Dismiss API error"
                className="rounded p-1 hover:bg-rose-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {speech.notice && (
            <div
              role="status"
              className="flex items-start justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-700"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#0F9D91]" />
                <span>{speech.notice}</span>
              </div>
              <button
                type="button"
                onClick={speech.clearNotice}
                aria-label="Dismiss speech notice"
                className="rounded p-1 hover:bg-slate-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Voice Interaction Studio */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col items-center gap-4 text-center">
          <RecordingIndicator
            isListening={recognition.isListening}
            isProcessing={isProcessing}
            recognitionLocale={currentLanguageConfig.speechRecognitionLang}
          />

          <div className="flex items-center gap-4 py-2">
            <MicrophoneButton
              isListening={recognition.isListening}
              isSupported={recognition.isSupported}
              disabled={isProcessing}
              onStart={handleStartRecording}
              onStop={recognition.stopListening}
            />

            {recognition.isListening && (
              <button
                type="button"
                onClick={recognition.stopListening}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                <Square className="h-3 w-3 fill-current" />
                <span>Stop Recording</span>
              </button>
            )}
          </div>

          {!recognition.isSupported && (
            <p className="text-xs text-amber-800">
              Web Speech API recognition is not available in this browser. Please
              use the text input fallback below.
            </p>
          )}
        </div>

        {/* Editable Recognized Text / Fallback Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmitText();
          }}
          className="mt-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <label
              htmlFor="voice-transcript-input"
              className="text-xs font-semibold text-[#123B65]"
            >
              Recognized Speech / Text Fallback (Editable before sending)
            </label>
            <button
              type="button"
              onClick={handleClearConversation}
              disabled={isProcessing}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#123B65]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear Conversation</span>
            </button>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <textarea
              id="voice-transcript-input"
              rows={2}
              value={draftText}
              disabled={isProcessing}
              onChange={(e) => {
                setDraftText(e.target.value);
                setLastInputMode("text");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmitText();
                }
              }}
              placeholder={currentLanguageConfig.placeholder}
              className="min-h-[56px] flex-1 resize-y rounded-2xl border border-slate-200 bg-[#F5F7FA] px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#0F9D91] focus:bg-white focus:outline-none disabled:opacity-60"
            />

            <button
              type="submit"
              disabled={!draftText.trim() || isProcessing}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#123B65] px-5 text-xs font-semibold text-white transition hover:bg-[#0c2744] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>{isProcessing ? "Sending..." : "Send Message"}</span>
            </button>
          </div>
        </form>

        {/* Suggested Voice Questions */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Suggested Questions:
          </span>
          {currentLanguageConfig.suggestedQuestions.map((q) => (
            <button
              key={q}
              type="button"
              disabled={isProcessing}
              onClick={() => handleSubmitText(q, "text")}
              className="rounded-full border border-slate-200 bg-[#F5F7FA] px-3 py-1 text-left text-xs font-medium text-[#123B65] transition hover:border-[#0F9D91] hover:text-[#0F9D91] disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Speech Playback Controls */}
        <div className="mt-4">
          <SpeechControls
            isSupported={speech.isSupported}
            status={speech.status}
            rate={speech.rate}
            onRateChange={speech.setRate}
            includeCitations={includeCitations}
            onToggleCitations={setIncludeCitations}
            hasPlayableResponse={Boolean(latestPlayableAssistant)}
            onPlayLatest={() =>
              latestPlayableAssistant && handlePlayMessage(latestPlayableAssistant)
            }
            onPause={speech.pause}
            onResume={speech.resume}
            onStop={speech.stop}
          />
        </div>
      </section>

      {/* Conversation History */}
      <section className="rounded-2xl border border-slate-200 bg-[#F5F7FA]/80 p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#123B65]">
            Voice &amp; Text Conversation History
          </h3>
          <span className="text-[11px] text-slate-400">
            Session history only • Recordings are not stored
          </span>
        </div>

        <div className="space-y-4">
          {messages.map((msg) => (
            <VoiceMessage
              key={msg.id}
              message={msg}
              speechStatus={speech.status}
              isCurrentSpeaking={speech.speakingId === msg.id && speech.status !== "idle"}
              speechSupported={speech.isSupported}
              onPlay={handlePlayMessage}
              onPause={speech.pause}
              onResume={speech.resume}
              onStop={speech.stop}
            />
          ))}
          <div ref={bottomRef} />
        </div>
      </section>
    </div>
  );
}
