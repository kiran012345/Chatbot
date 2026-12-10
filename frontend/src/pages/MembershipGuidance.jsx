import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  BotMessageSquare,
  ExternalLink,
  FileText,
  Loader2,
  Send,
  Users,
} from "lucide-react";
import MembershipGuide from "../components/MembershipGuide";
import {
  COOPERATIVE_CATEGORIES,
  getLocalizedCategoryName,
} from "../config/cooperativeI18n";
import { useAppContext } from "../context/AppContext";
import {
  askMembershipQuestion,
  fetchMembershipGuide,
} from "../services/cooperativeService";
import { getDocumentViewUrl } from "../services/documentService";
import { fetchLegalJurisdictions } from "../services/legalService";

const SAMPLE_QUESTIONS = [
  "Who can become a member of a PACS cooperative society?",
  "What voting rights do members hold in Annual General Meetings?",
  "How can a member withdraw or appeal wrongful membership rejection?",
];

export default function MembershipGuidance() {
  const { language } = useAppContext();

  const [jurisdictions, setJurisdictions] = useState([]);
  const [jurisdictionId, setJurisdictionId] = useState("central-mscs");
  const [societyType, setSocietyType] = useState(COOPERATIVE_CATEGORIES[0]);
  const [guide, setGuide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState(null);
  const [askError, setAskError] = useState("");

  useEffect(() => {
    fetchLegalJurisdictions()
      .then((list) => {
        setJurisdictions(list || []);
        if (list?.length) {
          setJurisdictionId(list[0].jurisdiction_id);
        }
      })
      .catch(() => {});
  }, []);

  const loadGuide = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchMembershipGuide({
        jurisdictionId,
        societyType,
        language: language === "auto" ? "en" : language,
      });
      setGuide(res);
    } catch (err) {
      setError(err?.message || "Failed to load membership guidance.");
    } finally {
      setLoading(false);
    }
  }, [jurisdictionId, societyType, language]);

  useEffect(() => {
    loadGuide();
  }, [loadGuide]);

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim() || asking) return;
    setAsking(true);
    setAskError("");
    setAnswer(null);
    try {
      const res = await askMembershipQuestion({
        question: question.trim(),
        jurisdictionId,
        societyType,
        language,
      });
      setAnswer(res);
    } catch (err) {
      setAskError(
        err?.message ||
          "Unable to answer via AI right now. Verify GEMINI_API_KEY configuration or review official sections below."
      );
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/cooperatives"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F9D91] hover:underline mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Cooperative Directory
          </Link>
          <h1 className="text-xl sm:text-2xl font-bold text-[#123B65] flex items-center gap-2">
            <Users className="w-6 h-6 text-[#0F9D91]" />
            Cooperative Membership Guidance &amp; Legal Q&amp;A
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Explore eligibility, rights, responsibilities, voting rules, withdrawal processes, and ask RAG-grounded membership questions.
          </p>
        </div>
      </div>

      {/* Jurisdiction & Category Filter */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Jurisdiction / Cooperative Act
          </label>
          <select
            value={jurisdictionId}
            onChange={(e) => setJurisdictionId(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#0F9D91] focus:outline-none"
          >
            {jurisdictions.map((j) => (
              <option key={j.jurisdiction_id} value={j.jurisdiction_id}>
                {j.name} — {j.primary_legislation}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Cooperative Society Category
          </label>
          <select
            value={societyType}
            onChange={(e) => setSocietyType(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#0F9D91] focus:outline-none"
          >
            {COOPERATIVE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {getLocalizedCategoryName(c, language)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Interactive Membership AI Assistant */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <BotMessageSquare className="w-5 h-5 text-[#0F9D91]" />
          <div>
            <h2 className="text-base font-bold text-[#123B65]">
              Ask AI About Cooperative Membership
            </h2>
            <p className="text-xs text-slate-500">
              Uses Task 6 RAG Legal Assistant with official citations and selected jurisdiction context.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {SAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setQuestion(q)}
              className="rounded-full bg-[#F5F7FA] border border-slate-200 hover:border-[#0F9D91] px-3 py-1 text-xs text-slate-700"
            >
              {q}
            </button>
          ))}
        </div>

        <form onSubmit={handleAsk} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            required
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a question about cooperative membership eligibility, voting, or withdrawal..."
            className="flex-1 rounded-xl border border-slate-200 bg-[#F5F7FA] px-4 py-2.5 text-sm focus:border-[#0F9D91] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={asking || !question.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#123B65] hover:bg-[#0e2e4f] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition disabled:opacity-60"
          >
            {asking ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Asking...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Ask Assistant</span>
              </>
            )}
          </button>
        </form>

        {askError ? (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 flex items-start gap-2 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{askError}</span>
          </div>
        ) : null}

        {answer ? (
          <div className="rounded-2xl bg-[#F5F7FA] border border-slate-200 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#123B65]">
                Jurisdiction: {answer.jurisdiction?.name}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  answer.rag_used
                    ? "bg-teal-50 text-[#0F9D91] border border-teal-200"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                {answer.rag_used ? "Grounded in RAG Documents" : "General Statutory Note"}
              </span>
            </div>
            <p className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">
              {answer.reply}
            </p>
            {answer.sources && answer.sources.length > 0 ? (
              <div className="pt-2 border-t border-slate-200 flex flex-wrap gap-2">
                {answer.sources.map((src, i) => (
                  <a
                    key={i}
                    href={getDocumentViewUrl(src.document_id, src.page)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#123B65] hover:border-[#0F9D91]"
                  >
                    <FileText className="w-3 h-3 text-[#0F9D91]" />
                    <span>
                      {src.document_name} p.{src.page}
                    </span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      {error ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-4 text-sm">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 flex items-center justify-center gap-3 text-sm text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin text-[#0F9D91]" />
          <span>Loading membership guide...</span>
        </div>
      ) : (
        <MembershipGuide guide={guide} />
      )}
    </div>
  );
}
