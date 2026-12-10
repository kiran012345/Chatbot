import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  BotMessageSquare,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileText,
  Info,
  Loader2,
  MapPin,
  Scale,
  Send,
  ShieldCheck,
  ShieldQuestion,
} from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { getDocumentViewUrl } from "../services/documentService";
import {
  askLegalQuestion,
  fetchLegalCategories,
  fetchLegalJurisdictions,
  fetchLegalTopicDetail,
  generateRegistrationGuide,
} from "../services/legalService";

const SOCIETY_TYPES = [
  "Primary Agricultural Credit Society (PACS)",
  "Dairy Cooperative Society",
  "Agricultural Marketing Cooperative",
  "Farmer Producer Cooperative",
  "Multi-State Cooperative Society",
  "Housing / Consumer Cooperative",
];

const LEGAL_SAMPLE_QUESTIONS = [
  "How do I register a cooperative society?",
  "What are the rights of cooperative society members?",
  "What is the role of a board of directors?",
  "What documents are required for registration?",
  "How are cooperative society disputes resolved?",
  "What is the difference between a state cooperative society and a multi-state cooperative society?",
];

export default function CooperativeLawsPage() {
  const { language, selectedLanguageLabel } = useAppContext();

  const [activeTab, setActiveTab] = useState("topics"); // "topics" | "registration" | "ai-legal"
  const [jurisdictions, setJurisdictions] = useState([]);
  const [selectedJurisdictionId, setSelectedJurisdictionId] = useState("ap-coop");
  const [categories, setCategories] = useState([]);
  const [selectedTopicId, setSelectedTopicId] = useState("registration");
  const [topicDetail, setTopicDetail] = useState(null);
  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingTopic, setLoadingTopic] = useState(false);
  const [error, setError] = useState("");

  // Registration Guide state
  const [societyType, setSocietyType] = useState(SOCIETY_TYPES[0]);
  const [regGuide, setRegGuide] = useState(null);
  const [loadingGuide, setLoadingGuide] = useState(false);

  // AI Legal Assistant state
  const [legalQuestion, setLegalQuestion] = useState("");
  const [askingLegal, setAskingLegal] = useState(false);
  const [legalAnswer, setLegalAnswer] = useState(null);
  const [legalError, setLegalError] = useState("");

  useEffect(() => {
    let active = true;
    setLoadingInit(true);
    Promise.all([fetchLegalJurisdictions(), fetchLegalCategories()])
      .then(([jurs, cats]) => {
        if (!active) return;
        setJurisdictions(jurs || []);
        setCategories(cats || []);
        if (cats?.length && !selectedTopicId) {
          setSelectedTopicId(cats[0].topic_id);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err?.response?.data?.detail ||
              err?.message ||
              "Unable to load cooperative legal modules."
          );
        }
      })
      .finally(() => {
        if (active) setLoadingInit(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedTopicId) return;
    let active = true;
    setLoadingTopic(true);
    fetchLegalTopicDetail(selectedTopicId, selectedJurisdictionId)
      .then((data) => {
        if (active) setTopicDetail(data);
      })
      .catch(() => {
        if (active) setTopicDetail(null);
      })
      .finally(() => {
        if (active) setLoadingTopic(false);
      });
    return () => {
      active = false;
    };
  }, [selectedTopicId, selectedJurisdictionId]);

  const loadRegistrationGuide = useCallback(async () => {
    setLoadingGuide(true);
    try {
      const data = await generateRegistrationGuide({
        jurisdictionId: selectedJurisdictionId,
        societyType,
        language,
      });
      setRegGuide(data);
    } catch {
      setRegGuide(null);
    } finally {
      setLoadingGuide(false);
    }
  }, [selectedJurisdictionId, societyType, language]);

  useEffect(() => {
    if (activeTab === "registration") {
      loadRegistrationGuide();
    }
  }, [activeTab, loadRegistrationGuide]);

  const handleAskLegal = async (questionText) => {
    const trimmed = (questionText ?? legalQuestion).trim();
    if (!trimmed || askingLegal) return;

    setAskingLegal(true);
    setLegalError("");
    setLegalQuestion(trimmed);
    try {
      const data = await askLegalQuestion({
        question: trimmed,
        jurisdictionId: selectedJurisdictionId,
        topicId: selectedTopicId,
        language,
      });
      setLegalAnswer(data);
    } catch (err) {
      setLegalAnswer(null);
      setLegalError(
        err?.response?.data?.detail ||
          err?.message ||
          "Unable to complete legal RAG query."
      );
    } finally {
      setAskingLegal(false);
    }
  };

  const selectedJurisdiction = jurisdictions.find(
    (j) => j.jurisdiction_id === selectedJurisdictionId
  );

  return (
    <div className="space-y-6">
      {/* Header + Jurisdiction Selector */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#123B65]/10 text-[#123B65]">
              <Scale className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#123B65]">
                Cooperative Legal Assistance
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-slate-600">
                Explore 11 cooperative governance & legal categories, jurisdiction-aware
                registration steps, and RAG-grounded legal Q&A.
              </p>
            </div>
          </div>

          {/* Jurisdiction Selector */}
          <div className="min-w-[260px] rounded-xl border border-[#123B65]/20 bg-[#F5F7FA] p-3">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-[#123B65]">
              <MapPin className="h-3.5 w-3.5 text-[#0F9D91]" />
              <span>Select Jurisdiction (State / Central)</span>
            </label>
            <select
              value={selectedJurisdictionId}
              onChange={(e) => setSelectedJurisdictionId(e.target.value)}
              aria-label="Select cooperative legal jurisdiction"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-[#0F9D91] focus:outline-none"
            >
              {jurisdictions.map((j) => (
                <option key={j.jurisdiction_id} value={j.jurisdiction_id}>
                  {j.name} ({j.level})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Legal Framework Distinction Callout */}
        {selectedJurisdiction && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-[#F5F7FA] p-4 text-xs text-slate-700">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-[#123B65]">
                Active Jurisdiction: {selectedJurisdiction.name} —{" "}
                {selectedJurisdiction.primary_legislation}
              </p>
              <a
                href={selectedJurisdiction.official_portal}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#0F9D91] hover:underline"
              >
                <span>Registrar Portal</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <p className="mt-1 text-slate-600">
              {selectedJurisdiction.model_bye_laws_note}
            </p>
          </div>
        )}

        {/* Sub-navigation Tabs */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => setActiveTab("topics")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === "topics"
                ? "bg-[#123B65] text-white"
                : "border border-slate-200 bg-[#F5F7FA] text-slate-700 hover:text-[#123B65]"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>11 Legal Categories</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("registration")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === "registration"
                ? "bg-[#123B65] text-white"
                : "border border-slate-200 bg-[#F5F7FA] text-slate-700 hover:text-[#123B65]"
            }`}
          >
            <ClipboardList className="h-4 w-4" />
            <span>8-Step Registration Guide</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("ai-legal")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === "ai-legal"
                ? "bg-[#0F9D91] text-white"
                : "border border-slate-200 bg-[#F5F7FA] text-slate-700 hover:text-[#0F9D91]"
            }`}
          >
            <BotMessageSquare className="h-4 w-4" />
            <span>AI Legal Assistant (RAG)</span>
          </button>
        </div>
      </section>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loadingInit ? (
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-[#0F9D91]" />
          <span>Loading cooperative legal modules...</span>
        </div>
      ) : activeTab === "topics" ? (
        /* Tab 1: 11 Legal Categories + Topic Details */
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-5">
            {categories.map((cat) => (
              <button
                key={cat.topic_id}
                type="button"
                onClick={() => setSelectedTopicId(cat.topic_id)}
                className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition ${
                  selectedTopicId === cat.topic_id
                    ? "border-[#0F9D91] bg-white shadow-sm ring-1 ring-[#0F9D91]/30"
                    : "border-slate-200 bg-white hover:border-[#123B65]/30"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                    selectedTopicId === cat.topic_id
                      ? "bg-[#0F9D91] text-white"
                      : "bg-[#123B65]/10 text-[#123B65]"
                  }`}
                >
                  {cat.category_number}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#123B65]">
                    {cat.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {cat.short_description}
                  </p>
                </div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-7">
            {loadingTopic ? (
              <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-[#0F9D91]" />
                <span>Loading legal topic details...</span>
              </div>
            ) : topicDetail ? (
              <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4">
                  <div>
                    <span className="text-xs font-semibold text-[#0F9D91]">
                      Category {topicDetail.category_number} of 11
                    </span>
                    <h3 className="mt-1 text-xl font-bold text-[#123B65]">
                      {topicDetail.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setLegalQuestion(`Explain ${topicDetail.title} under ${selectedJurisdiction?.name || "cooperative law"}.`);
                      setActiveTab("ai-legal");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F9D91] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0b7d73]"
                  >
                    <BotMessageSquare className="h-4 w-4" />
                    <span>Ask AI About This Topic</span>
                  </button>
                </div>

                <div>
                  <h4 className="text-sm font-bold text-[#123B65]">Overview</h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                    {topicDetail.overview}
                  </p>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950">
                  <p className="font-bold">
                    Multi-State Act vs. State Cooperative Legislation
                  </p>
                  <p className="mt-1 leading-relaxed">
                    {topicDetail.central_vs_state_distinction}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-4 text-xs text-slate-700">
                  <p className="font-bold text-[#123B65]">
                    Model Bye-Laws vs. Individual Society Bye-Laws
                  </p>
                  <p className="mt-1 leading-relaxed">
                    {topicDetail.model_vs_society_byelaws_note}
                  </p>
                </div>

                <div>
                  <h4 className="text-sm font-bold text-[#123B65]">
                    Key Legal Principles
                  </h4>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                    {topicDetail.key_provisions.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>

                {/* Official Sources & RAG Excerpts */}
                <div className="border-t border-slate-100 pt-4">
                  <h4 className="text-sm font-bold text-[#123B65]">
                    Official Legal Sources ({selectedJurisdiction?.name})
                  </h4>
                  <div className="mt-2 space-y-2">
                    {topicDetail.official_sources.map((src) => (
                      <div
                        key={src.source_id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F5F7FA] p-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-[#123B65]">
                            {src.document_name}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {src.issuing_authority} • Last verified:{" "}
                            {src.last_verified_date}
                          </p>
                        </div>
                        <a
                          href={src.official_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#0F9D91] hover:underline"
                        >
                          <span>Portal</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    ))}
                  </div>

                  {topicDetail.rag_excerpts?.length > 0 && (
                    <div className="mt-4">
                      <p className="mb-2 text-xs font-semibold text-[#123B65]">
                        Matching Uploaded Knowledge Base Documents
                      </p>
                      <div className="space-y-2">
                        {topicDetail.rag_excerpts.map((ex, i) => (
                          <a
                            key={i}
                            href={getDocumentViewUrl(ex.document_id, ex.page)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block rounded-xl border border-slate-200 p-3 text-xs hover:border-[#0F9D91]"
                          >
                            <div className="flex items-center justify-between font-semibold text-[#123B65]">
                              <span>{ex.document_name}</span>
                              <span>Page {ex.page}</span>
                            </div>
                            <p className="mt-1 line-clamp-2 text-[11px] text-slate-600">
                              {ex.text}
                            </p>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : activeTab === "registration" ? (
        /* Tab 2: 8-Step Jurisdiction-Aware Registration Guide */
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-lg font-bold text-[#123B65]">
                Cooperative Society Registration Guide
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Jurisdiction-specific navigation stages retrieved from verified
                statutes and uploaded RAG documents.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={societyType}
                onChange={(e) => setSocietyType(e.target.value)}
                aria-label="Select society type"
                className="rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs font-medium text-slate-800 focus:border-[#0F9D91] focus:outline-none"
              >
                {SOCIETY_TYPES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loadingGuide ? (
            <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-[#0F9D91]" />
              <span>Preparing jurisdiction-specific registration guide...</span>
            </div>
          ) : regGuide ? (
            <div className="space-y-5">
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <span>{regGuide.legal_framework_note}</span>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {regGuide.steps.map((step) => (
                  <div
                    key={step.step_number}
                    className="rounded-2xl border border-slate-200 bg-[#F5F7FA] p-4"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#123B65] text-xs font-bold text-white">
                        {step.step_number}
                      </span>
                      <h4 className="text-sm font-bold text-[#123B65]">
                        Step {step.step_number}: {step.title}
                      </h4>
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                      {step.general_guidance}
                    </p>
                    <div className="mt-2.5 rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-[#123B65]">
                      <strong>{regGuide.jurisdiction.name}:</strong>{" "}
                      {step.jurisdiction_specific_guidance}
                    </div>
                  </div>
                ))}
              </div>

              {regGuide.rag_sources.length > 0 && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                  <p className="mb-2 text-xs font-semibold text-emerald-900">
                    Supporting Knowledge Base Documents
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {regGuide.rag_sources.map((src) => (
                      <a
                        key={`${src.document_id}-p${src.page}`}
                        href={getDocumentViewUrl(src.document_id, src.page)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#123B65] hover:border-[#0F9D91]"
                      >
                        <FileText className="h-3.5 w-3.5 text-[#0F9D91]" />
                        <span>{src.document_name}</span>
                        <span>(Page {src.page})</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </section>
      ) : (
        /* Tab 3: AI Legal Assistant (RAG) */
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-[#123B65]">
                AI Legal Assistant ({selectedJurisdiction?.name})
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">
                Ask legal questions in{" "}
                <strong>{selectedLanguageLabel}</strong>. Answers are retrieved
                from uploaded official legal PDFs via FAISS and never fabricate
                statutory sections.
              </p>
            </div>
          </div>

          {/* Sample Legal Prompts */}
          <div className="flex flex-wrap gap-2">
            {LEGAL_SAMPLE_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={askingLegal}
                onClick={() => handleAskLegal(q)}
                className="rounded-full border border-slate-200 bg-[#F5F7FA] px-3 py-1.5 text-left text-xs font-medium text-[#123B65] transition hover:border-[#0F9D91] hover:text-[#0F9D91] disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAskLegal(legalQuestion);
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              type="text"
              value={legalQuestion}
              onChange={(e) => setLegalQuestion(e.target.value)}
              placeholder={`Ask a legal question for ${selectedJurisdiction?.name || "selected jurisdiction"}...`}
              aria-label="Legal question input"
              className="min-w-[240px] flex-1 rounded-xl border border-slate-200 bg-[#F5F7FA] px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#0F9D91] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={askingLegal || !legalQuestion.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F9D91] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0b7d73] disabled:opacity-50"
            >
              {askingLegal ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>{askingLegal ? "Analyzing..." : "Ask Legal AI"}</span>
            </button>
          </form>

          {legalError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
              {legalError}
            </div>
          )}

          {legalAnswer && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-[#F5F7FA] p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#123B65]">
                  Jurisdiction: {legalAnswer.jurisdiction.name}
                </span>
                {legalAnswer.rag_used ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                    <ShieldCheck className="h-3 w-3" />
                    Document Grounded
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200">
                    <ShieldQuestion className="h-3 w-3" />
                    Insufficient Uploaded Docs
                  </span>
                )}
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200">
                  Response: {legalAnswer.response_language}
                </span>
              </div>

              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800">
                {legalAnswer.reply}
              </p>

              {legalAnswer.sources?.length > 0 && (
                <div className="border-t border-slate-200 pt-3">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#123B65]">
                    Cited Legal Documents
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {legalAnswer.sources.map((src) => (
                      <a
                        key={`${src.document_id}-p${src.page}`}
                        href={getDocumentViewUrl(src.document_id, src.page)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#123B65] hover:border-[#0F9D91]"
                      >
                        <FileText className="h-3.5 w-3.5 text-[#0F9D91]" />
                        <span>{src.document_name}</span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold">
                          Page {src.page}
                        </span>
                        <ExternalLink className="h-3 w-3 opacity-60" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {legalAnswer.official_sources?.length > 0 && (
                <div className="border-t border-slate-200 pt-3">
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Official Statutory Reference
                  </p>
                  {legalAnswer.official_sources.map((src) => (
                    <a
                      key={src.source_id}
                      href={src.official_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F9D91] hover:underline"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>
                        {src.document_name} ({src.issuing_authority})
                      </span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
