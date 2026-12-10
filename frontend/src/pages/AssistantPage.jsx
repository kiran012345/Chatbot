import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  AlertCircle,
  Bot,
  Globe,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import ChatInput from "../components/ChatInput";
import ChatMessage from "../components/ChatMessage";
import {
  getLanguageNativeName,
  getLanguageOption,
} from "../config/languages";
import { SUPPORTED_LANGUAGES, useAppContext } from "../context/AppContext";
import { useSpeechSynthesis } from "../hooks/useSpeechSynthesis";
import { fetchChatHealth, sendChatMessage } from "../services/chatService";

const MAX_SESSION_HISTORY_MESSAGES = 6;

function formatTime() {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function createWelcomeMessage(languageCode) {
  const config = getLanguageOption(languageCode);
  return {
    id: `welcome-${languageCode}`,
    role: "assistant",
    isWelcome: true,
    languageLabel: config.nativeName,
    timestamp: "Session Ready",
    content: config.welcomeMessage,
  };
}

export default function AssistantPage() {
  const location = useLocation();
  const { language, setLanguage, currentLanguageConfig } = useAppContext();
  const speech = useSpeechSynthesis();

  const [messages, setMessages] = useState(() => [
    createWelcomeMessage(language),
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [chatStatus, setChatStatus] = useState(null);
  const [conversationLanguage, setConversationLanguage] = useState(null);

  const handledInitialPromptRef = useRef(null);
  const bottomRef = useRef(null);
  const messagesRef = useRef(messages);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    let active = true;
    fetchChatHealth()
      .then((data) => {
        if (active) setChatStatus(data);
      })
      .catch(() => {
        if (active) setChatStatus({ status: "offline", configured: false });
      });
    return () => {
      active = false;
    };
  }, []);

  // Update the initial welcome bubble dynamically when language changes before chatting
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].isWelcome) {
        return [createWelcomeMessage(language)];
      }
      return prev;
    });
    if (language !== "auto") {
      setConversationLanguage(language);
    }
  }, [language]);

  const handleSendMessage = useCallback(
    async (text) => {
      const trimmed = text.trim();
      if (!trimmed || isLoading) return;

      speech.stop();
      setErrorMessage("");

      // Collect recent non-welcome turns for context continuity
      const recentHistory = messagesRef.current
        .filter((item) => !item.isWelcome)
        .slice(-MAX_SESSION_HISTORY_MESSAGES)
        .map((item) => ({
          role: item.role,
          content: item.content,
        }));

      const userMsg = {
        id: `user-${Date.now()}`,
        role: "user",
        languageLabel: currentLanguageConfig.nativeName,
        timestamp: formatTime(),
        content: trimmed,
      };

      setMessages((prev) => [...prev, userMsg]);
      setInputValue("");
      setIsLoading(true);

      try {
        const data = await sendChatMessage({
          message: trimmed,
          language,
          history: recentHistory,
          conversationLanguage: language === "auto" ? conversationLanguage : null,
        });

        const responseLangCode = data.response_language || "en";
        const detectedLangCode = data.detected_language || responseLangCode;
        const responseNative = getLanguageNativeName(responseLangCode);

        if (language === "auto" && responseLangCode !== "unknown") {
          setConversationLanguage(responseLangCode);
        }

        const assistantBadge =
          language === "auto" && detectedLangCode !== "unknown"
            ? `Detected: ${getLanguageNativeName(detectedLangCode)}`
            : responseNative;

        const assistantMsg = {
          id: `assistant-${Date.now() + 1}`,
          role: "assistant",
          languageCode: responseLangCode,
          languageLabel: assistantBadge,
          timestamp: formatTime(),
          content: data.reply,
          sources: data.sources || [],
          ragUsed: Boolean(data.rag_used),
        };

        setMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        setErrorMessage(
          err?.message || "Failed to receive a response from the AI assistant."
        );
      } finally {
        setIsLoading(false);
      }
    },
    [
      conversationLanguage,
      currentLanguageConfig.nativeName,
      isLoading,
      language,
    ]
  );

  useEffect(() => {
    const incomingPrompt = location.state?.initialPrompt;
    if (incomingPrompt && handledInitialPromptRef.current !== incomingPrompt) {
      handledInitialPromptRef.current = incomingPrompt;
      handleSendMessage(incomingPrompt);
    }
  }, [location.state, handleSendMessage]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleClearConversation = () => {
    speech.stop();
    setMessages([createWelcomeMessage(language)]);
    setInputValue("");
    setErrorMessage("");
    setConversationLanguage(language === "auto" ? null : language);
  };

  const statusBadgeText =
    chatStatus === null
      ? "Checking AI..."
      : chatStatus.status === "ready"
        ? "Gemini AI Ready"
        : chatStatus.status === "unconfigured"
          ? "API Key Missing"
          : "Backend Offline";

  const statusBadgeClass =
    chatStatus?.status === "ready"
      ? "bg-emerald-400/20 text-emerald-100"
      : chatStatus?.status === "unconfigured" || chatStatus?.status === "offline"
        ? "bg-amber-400/20 text-amber-100"
        : "bg-white/15 text-teal-100";

  const activeLanguageDisplay =
    language === "auto" && conversationLanguage
      ? `Auto-Detect (${getLanguageNativeName(conversationLanguage)})`
      : currentLanguageConfig.nativeName;

  return (
    <div className="space-y-4">
      {/* Error Notification Banner */}
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900 shadow-xs"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div>
              <p className="font-semibold">Unable to complete request</p>
              <p className="mt-0.5 text-rose-800">{errorMessage}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setErrorMessage("")}
            aria-label="Dismiss error"
            className="rounded-lg p-1 text-rose-500 transition hover:bg-rose-100 hover:text-rose-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Chat Container */}
      <div className="flex h-[calc(100vh-12.5rem)] min-h-[520px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {/* Chat Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-[#123B65] px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F9D91] text-white">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold sm:text-base">
                  Cooperative Connect AI
                </h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${statusBadgeClass}`}
                >
                  <Sparkles className="h-3 w-3" />
                  {statusBadgeText}
                </span>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-medium text-teal-100">
                  {activeLanguageDisplay}
                </span>
              </div>
              <p className="text-xs text-slate-200">
                Multilingual cooperative governance, legal, scheme & agricultural
                assistant
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white">
              <Globe className="h-4 w-4 text-teal-200" />
              <span className="sr-only">Response language</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                aria-label="Assistant language selector"
                className="cursor-pointer bg-transparent text-xs font-medium text-white focus:outline-none [&>option]:text-slate-900"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={handleClearConversation}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          </div>
        </div>

        {/* Language-Specific Suggested Prompts Strip */}
        <div className="border-b border-slate-100 bg-[#F5F7FA] px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Suggested:
            </span>
            {currentLanguageConfig.suggestedQuestions.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isLoading}
                onClick={() => handleSendMessage(prompt)}
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-left text-xs font-medium text-[#123B65] transition hover:border-[#0F9D91] hover:text-[#0F9D91] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Messages Scroll Area */}
        <div className="flex-1 space-y-4 overflow-y-auto bg-[#F5F7FA]/60 p-4 sm:p-6">
          {messages.map((message) => (
            <ChatMessage
              key={message.id}
              message={message}
              speechSupported={speech.isSupported}
              speechStatus={speech.status}
              isCurrentSpeaking={
                speech.speakingId === message.id && speech.status !== "idle"
              }
              onPlay={(msg) =>
                speech.speak({
                  id: msg.id,
                  text: msg.content,
                  languageCode:
                    msg.languageCode || (language === "auto" ? "en" : language),
                  includeCitations: false,
                  sources: msg.sources || [],
                })
              }
              onPause={speech.pause}
              onResume={speech.resume}
              onStop={speech.stop}
            />
          ))}

          {/* Typing / Loading Indicator */}
          {isLoading && (
            <div className="flex items-start gap-3" aria-live="polite">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F9D91]/15 text-[#0F9D91]">
                <Bot className="h-5 w-5" />
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#123B65]">
                    Cooperative Connect AI
                  </span>
                  <span className="text-[11px] text-slate-400">
                    responding in {activeLanguageDisplay}...
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#0F9D91] [animation-delay:-0.3s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#0F9D91] [animation-delay:-0.15s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#0F9D91]" />
                </div>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Message Input Footer */}
        <div className="border-t border-slate-200 bg-white p-4">
          <ChatInput
            value={inputValue}
            onChange={setInputValue}
            onSubmit={handleSendMessage}
            disabled={isLoading}
            loading={isLoading}
            placeholder={currentLanguageConfig.placeholder}
          />
          <p className="mt-2 text-[11px] text-slate-400">
            Session-only conversation context (not permanently stored). Responses
            are informational and not official legal advice.
          </p>
        </div>
      </div>
    </div>
  );
}
