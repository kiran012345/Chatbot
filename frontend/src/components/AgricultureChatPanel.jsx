import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  BotMessageSquare,
  Camera,
  Info,
  Loader2,
  Send,
  ShieldAlert,
} from "lucide-react";
import { getAgricultureLabels } from "../config/agricultureI18n";
import { getLanguageNativeName } from "../config/languages";
import { useAppContext } from "../context/AppContext";
import { sendAgricultureChat } from "../services/agricultureService";
import AgricultureSourceCitation from "./AgricultureSourceCitation";

const SAMPLE_QUESTIONS = [
  "Which crops are suitable for black cotton soil with moderate rainfall?",
  "How can I manage pests in paddy safely using IPM?",
  "What are common diseases affecting cotton and how to prevent them?",
  "How should I manage irrigation during dry periods?",
  "What is crop rotation and how does it improve soil fertility?",
  "Which government schemes support farmers?",
];

export default function AgricultureChatPanel({ initialPrompt = "" }) {
  const { language } = useAppContext();
  const labels = getAgricultureLabels(language);

  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState(initialPrompt);
  const [cropName, setCropName] = useState("");
  const [stateName, setStateName] = useState("");
  const [districtName, setDistrictName] = useState("");
  const [conversationLanguage, setConversationLanguage] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [imageNote, setImageNote] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    const text = question.trim();
    if (!text || sending) return;

    setError("");
    const userMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
      cropName,
    };
    setMessages((prev) => [...prev, userMsg]);
    setQuestion("");
    setSending(true);

    try {
      const data = await sendAgricultureChat({
        message: text,
        language,
        crop_name: cropName.trim() || null,
        state: stateName.trim() || null,
        district: districtName.trim() || null,
        conversation_language:
          language === "auto" ? conversationLanguage : null,
      });

      if (language === "auto" && data.response_language !== "unknown") {
        setConversationLanguage(data.response_language);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now() + 1}`,
          role: "assistant",
          content: data.reply,
          languageLabel: getLanguageNativeName(data.response_language),
          ragUsed: Boolean(data.rag_used),
          aiLabel: data.ai_generated_label,
          sources: data.sources || [],
          schemes: data.relevant_schemes || [],
        },
      ]);
    } catch (err) {
      setError(
        err?.message ||
          "Unable to reach the Agricultural AI Assistant right now."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-2.5 text-xs text-amber-900">
        <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <span>{labels.safetyBanner}</span>
      </div>

      {/* Optional Farm Context Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <label className="block font-semibold text-slate-500 mb-1">
            Crop (Optional)
          </label>
          <input
            type="text"
            value={cropName}
            onChange={(e) => setCropName(e.target.value)}
            placeholder="e.g. Rice, Cotton, Maize"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs sm:text-sm focus:border-[#0F9D91] focus:outline-none"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-500 mb-1">
            State (Optional)
          </label>
          <input
            type="text"
            value={stateName}
            onChange={(e) => setStateName(e.target.value)}
            placeholder="e.g. Telangana"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs sm:text-sm focus:border-[#0F9D91] focus:outline-none"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-500 mb-1">
            District (Optional)
          </label>
          <input
            type="text"
            value={districtName}
            onChange={(e) => setDistrictName(e.target.value)}
            placeholder="e.g. Warangal"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs sm:text-sm focus:border-[#0F9D91] focus:outline-none"
          />
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {SAMPLE_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => setQuestion(q)}
            className="rounded-full bg-white border border-slate-200 hover:border-[#0F9D91] px-3 py-1.5 text-xs text-slate-700 transition"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Conversation Feed */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4 min-h-[300px]">
        {messages.length === 0 ? (
          <div className="py-10 text-center space-y-2 text-slate-500">
            <BotMessageSquare className="w-8 h-8 text-[#0F9D91] mx-auto" />
            <p className="text-sm font-semibold text-[#123B65]">
              Ask any crop, pest, soil, irrigation, or agricultural scheme question
            </p>
            <p className="text-xs max-w-lg mx-auto">
              Supports English, తెలుగు, हिन्दी, தமிழ், ಕನ್ನಡ, മലയാളം, and auto-detection. Answers use Knowledge Base RAG citations when available.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-2xl p-4 ${
                  m.role === "user"
                    ? "bg-[#123B65] text-white ml-auto max-w-2xl"
                    : "bg-[#F5F7FA] border border-slate-200 text-slate-800 mr-auto max-w-4xl space-y-3"
                }`}
              >
                {m.role === "assistant" ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-[#123B65]">
                      {m.aiLabel}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 font-semibold text-slate-600">
                        {m.languageLabel}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-semibold ${
                          m.ragUsed
                            ? "bg-teal-50 text-[#0F9D91] border border-teal-200"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {m.ragUsed ? "RAG Document Grounded" : "General Guidance"}
                      </span>
                    </div>
                  </div>
                ) : null}

                <p className="text-sm whitespace-pre-line leading-relaxed">
                  {m.content}
                </p>

                {m.role === "assistant" && m.sources?.length > 0 ? (
                  <AgricultureSourceCitation citations={m.sources} />
                ) : null}

                {m.role === "assistant" && m.schemes?.length > 0 ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {m.schemes.map((s) => (
                      <Link
                        key={s.scheme_id}
                        to={`/schemes/${s.scheme_id}`}
                        className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#123B65] hover:border-[#0F9D91]"
                      >
                        Scheme: {s.scheme_name}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}

        {error ? (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 flex items-start gap-2 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        ) : null}

        {/* Optional Crop Photo Notice (never pretends text model performs vision diagnosis) */}
        {imageNote ? (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 flex items-start gap-2 text-xs text-amber-900">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>{imageNote}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5">
          <label
            title="Crop image analysis note"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600 cursor-pointer shrink-0"
          >
            <Camera className="w-4 h-4 text-[#0F9D91]" />
            <span className="sm:hidden">Crop Image</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) {
                  setImageNote(
                    "Note: Automated image-based crop disease diagnosis is a future vision-model integration and is not active yet. Describe visible symptoms in text or consult your District KVK / Agricultural Officer with clear photos."
                  );
                }
                e.target.value = "";
              }}
            />
          </label>

          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={labels.chatPlaceholder}
            className="flex-1 rounded-xl border border-slate-200 bg-[#F5F7FA] px-4 py-2.5 text-sm focus:border-[#0F9D91] focus:bg-white focus:outline-none"
          />

          <button
            type="submit"
            disabled={sending || !question.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#123B65] hover:bg-[#0e2e4f] text-white px-5 py-2.5 text-xs sm:text-sm font-semibold transition disabled:opacity-60"
          >
            {sending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Sending...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Ask AI</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
