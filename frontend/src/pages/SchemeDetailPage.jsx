import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Globe,
  HelpCircle,
  Info,
  Loader2,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { getDocumentViewUrl } from "../services/documentService";
import {
  evaluateSchemeEligibility,
  explainSchemeInLanguage,
  fetchSchemeDetail,
} from "../services/schemeService";

const STATES_LIST = [
  "Andhra Pradesh",
  "Telangana",
  "Tamil Nadu",
  "Karnataka",
  "Kerala",
  "Maharashtra",
  "Uttar Pradesh",
  "Gujarat",
  "Other State / UT",
];

const APPLICANT_TYPES = [
  "Individual Farmer",
  "Tenant Farmer / Sharecropper",
  "Cooperative Society / PACS Member",
  "Farmer Producer Organisation (FPO)",
  "Rural / Agri-Entrepreneur",
];

export default function SchemeDetailPage() {
  const { schemeId } = useParams();
  const { language, selectedLanguageLabel } = useAppContext();

  const [scheme, setScheme] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Multilingual explanation state
  const [explaining, setExplaining] = useState(false);
  const [translatedSummary, setTranslatedSummary] = useState("");
  const [explainError, setExplainError] = useState("");

  // Eligibility Assistant state (no Aadhaar, bank accounts, or sensitive PII)
  const [stateInput, setStateInput] = useState("Andhra Pradesh");
  const [applicantType, setApplicantType] = useState("Individual Farmer");
  const [activity, setActivity] = useState("Crop Cultivation (Kharif / Rabi)");
  const [landOrProject, setLandOrProject] = useState("Cultivable Landholding");
  const [assistanceGoal, setAssistanceGoal] = useState("Direct support / subsidy");
  const [evaluating, setEvaluating] = useState(false);
  const [eligibilityResult, setEligibilityResult] = useState(null);
  const [eligibilityError, setEligibilityError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setTranslatedSummary("");
    setExplainError("");
    setEligibilityResult(null);

    fetchSchemeDetail(schemeId)
      .then((data) => {
        if (active) setScheme(data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err?.response?.data?.detail ||
              err?.message ||
              "Unable to load scheme details."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [schemeId]);

  const handleTranslateExplain = async () => {
    setExplaining(true);
    setExplainError("");
    try {
      const targetLang = language === "auto" ? "en" : language;
      const data = await explainSchemeInLanguage(schemeId, targetLang);
      setTranslatedSummary(data.explanation);
    } catch (err) {
      setExplainError(
        err?.response?.data?.detail ||
          err?.message ||
          "Unable to generate multilingual explanation right now."
      );
    } finally {
      setExplaining(false);
    }
  };

  const handleEligibilitySubmit = async (e) => {
    e.preventDefault();
    setEvaluating(true);
    setEligibilityError("");
    try {
      const targetLang = language === "auto" ? "en" : language;
      const data = await evaluateSchemeEligibility({
        scheme_id: schemeId,
        state: stateInput,
        applicant_type: applicantType,
        agricultural_activity: activity,
        land_or_project_category: landOrProject,
        assistance_goal: assistanceGoal,
        language: targetLang,
      });
      setEligibilityResult(data);
    } catch (err) {
      setEligibilityError(
        err?.response?.data?.detail ||
          err?.message ||
          "Unable to evaluate preliminary eligibility."
      );
    } finally {
      setEvaluating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin text-[#0F9D91]" />
        <span>Loading scheme details...</span>
      </div>
    );
  }

  if (error || !scheme) {
    return (
      <div className="space-y-4 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        <p className="font-semibold">{error || "Scheme not found."}</p>
        <Link
          to="/schemes"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#123B65] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Government Schemes</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/schemes"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#123B65] hover:text-[#0F9D91]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to All Schemes</span>
        </Link>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <CalendarCheck className="h-4 w-4 text-[#0F9D91]" />
          <span>Last Verified: {scheme.last_verified_date}</span>
        </div>
      </div>

      {/* Scheme Hero Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#123B65]/8 px-2.5 py-1 text-xs font-semibold text-[#123B65]">
                {scheme.category}
              </span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                {scheme.verification_status === "verified"
                  ? "Verified Official Summary"
                  : "Information not yet verified"}
              </span>
            </div>

            <h2 className="mt-3 text-2xl font-bold text-[#123B65]">
              {scheme.name}
            </h2>
            <p className="mt-1.5 flex items-center gap-2 text-xs font-medium text-slate-600">
              <Building2 className="h-4 w-4 text-[#0F9D91]" />
              <span>{scheme.department}</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleTranslateExplain}
              disabled={explaining}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#123B65]/20 bg-[#F5F7FA] px-3.5 py-2 text-xs font-semibold text-[#123B65] transition hover:border-[#0F9D91] hover:text-[#0F9D91] disabled:opacity-50"
            >
              {explaining ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Globe className="h-3.5 w-3.5 text-[#0F9D91]" />
              )}
              <span>
                Explain in{" "}
                {language === "auto" ? "English" : selectedLanguageLabel}
              </span>
            </button>

            <a
              href={scheme.official_portal_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F9D91] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0b7d73]"
            >
              <span>Official Application Portal</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Required Disclaimer */}
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <span>{scheme.disclaimer}</span>
        </div>

        {/* Disambiguation Note (e.g., PMKSY Sinchayee vs SAMPADA) */}
        {scheme.disambiguation_note && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#123B65]/20 bg-[#123B65]/5 p-3 text-xs text-[#123B65]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#123B65]" />
            <span>{scheme.disambiguation_note}</span>
          </div>
        )}

        {/* Multilingual AI Explanation Panel */}
        {explainError && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            {explainError}
          </div>
        )}
        {translatedSummary && (
          <div className="mt-4 rounded-xl border border-[#0F9D91]/30 bg-[#0F9D91]/5 p-4">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#0F9D91]">
              <Sparkles className="h-4 w-4" />
              <span>Multilingual Explanation ({selectedLanguageLabel})</span>
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800">
              {translatedSummary}
            </p>
          </div>
        )}
      </section>

      {/* Main Details Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          {/* 1. About & 2. Objectives */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-base font-bold text-[#123B65]">
              1. About the Scheme
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              {scheme.about}
            </p>

            <h3 className="mt-5 text-base font-bold text-[#123B65]">
              2. Objectives
            </h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
              {scheme.objectives.map((obj, idx) => (
                <li key={idx}>{obj}</li>
              ))}
            </ul>
          </section>

          {/* 3. Ministry, 4. Eligibility, 5. Benefits */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
            <div>
              <h3 className="text-base font-bold text-[#123B65]">
                3. Responsible Ministry or Department
              </h3>
              <p className="mt-1.5 text-sm text-slate-700">{scheme.department}</p>
            </div>

            <div>
              <h3 className="text-base font-bold text-[#123B65]">
                4. Eligibility Criteria
              </h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                {scheme.eligibility_criteria.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-base font-bold text-[#123B65]">
                5. Benefits and Financial Assistance
              </h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                {scheme.benefits.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </section>

          {/* 6. Required Documents & 7. Application Procedure & 8. Portal */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
            <div>
              <h3 className="text-base font-bold text-[#123B65]">
                6. Required Documents
              </h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                {scheme.required_documents.map((doc, idx) => (
                  <li key={idx}>{doc}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-base font-bold text-[#123B65]">
                7. Application Procedure
              </h3>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-slate-700">
                {scheme.application_procedure.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            </div>

            <div>
              <h3 className="text-base font-bold text-[#123B65]">
                8. Official Application Portal
              </h3>
              <a
                href={scheme.official_portal_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F9D91] hover:underline"
              >
                <span>{scheme.official_portal_url}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </section>

          {/* 9. FAQs */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#123B65]">
              <HelpCircle className="h-4 w-4 text-[#0F9D91]" />
              <span>9. Frequently Asked Questions</span>
            </h3>
            <div className="mt-3 space-y-3">
              {scheme.faqs.map((faq, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-100 bg-[#F5F7FA] p-3.5"
                >
                  <p className="text-xs font-semibold text-[#123B65]">
                    {faq.question}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column: Interactive Eligibility Assistant & Official Sources */}
        <div className="space-y-5 lg:col-span-5">
          {/* Interactive Eligibility Assistant */}
          <section className="rounded-2xl border border-[#0F9D91]/30 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F9D91]/10 text-[#0F9D91]">
                <ClipboardCheck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#123B65]">
                  Scheme Eligibility Assistant
                </h3>
                <p className="text-[11px] text-slate-500">
                  Preliminary guidance only (no Aadhaar or bank details collected)
                </p>
              </div>
            </div>

            <form onSubmit={handleEligibilitySubmit} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  1. Which state do you live in?
                </label>
                <select
                  value={stateInput}
                  onChange={(e) => setStateInput(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs text-slate-800 focus:border-[#0F9D91] focus:outline-none"
                >
                  {STATES_LIST.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  2. Applicant category
                </label>
                <select
                  value={applicantType}
                  onChange={(e) => setApplicantType(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs text-slate-800 focus:border-[#0F9D91] focus:outline-none"
                >
                  {APPLICANT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  3. Type of agricultural or cooperative activity
                </label>
                <input
                  type="text"
                  value={activity}
                  onChange={(e) => setActivity(e.target.value)}
                  required
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs text-slate-800 focus:border-[#0F9D91] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  4. Landholding or project category
                </label>
                <input
                  type="text"
                  value={landOrProject}
                  onChange={(e) => setLandOrProject(e.target.value)}
                  placeholder="e.g., Cultivable landholding, Tenant, Cold storage project"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs text-slate-800 focus:border-[#0F9D91] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  5. Assistance required
                </label>
                <input
                  type="text"
                  value={assistanceGoal}
                  onChange={(e) => setAssistanceGoal(e.target.value)}
                  placeholder="e.g., Income support, Crop insurance, Infrastructure loan"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs text-slate-800 focus:border-[#0F9D91] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={evaluating}
                className="w-full rounded-xl bg-[#123B65] py-2.5 text-xs font-semibold text-white transition hover:bg-[#0c2744] disabled:opacity-50"
              >
                {evaluating
                  ? "Checking Verified Criteria..."
                  : "Check Preliminary Eligibility"}
              </button>
            </form>

            {eligibilityError && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                {eligibilityError}
              </div>
            )}

            {eligibilityResult && (
              <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-[#F5F7FA] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#123B65]">
                    Preliminary Result
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      eligibilityResult.preliminary_status.includes("Likely")
                        ? "bg-emerald-100 text-emerald-800"
                        : eligibilityResult.preliminary_status.includes("Not")
                          ? "bg-rose-100 text-rose-800"
                          : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {eligibilityResult.preliminary_status}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-slate-700">
                  {eligibilityResult.summary}
                </p>

                <div className="space-y-2">
                  {eligibilityResult.criteria_breakdown.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#123B65]">
                          {item.criterion}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                            item.status === "satisfied"
                              ? "bg-emerald-50 text-emerald-700"
                              : item.status === "not_met"
                                ? "bg-rose-50 text-rose-700"
                                : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {item.status.replace("_", " ")}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600">
                        {item.explanation}
                      </p>
                    </div>
                  ))}
                </div>

                <p className="text-[11px] italic text-slate-500">
                  {eligibilityResult.disclaimer}
                </p>
              </div>
            )}
          </section>

          {/* 10. Official Sources & 11. Last Verified Date */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-base font-bold text-[#123B65]">
              10. Official Sources & References
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              11. Last Verified Date: <strong>{scheme.last_verified_date}</strong>
            </p>

            <div className="mt-3 space-y-2.5">
              {scheme.official_sources.length === 0 ? (
                <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                  Information not yet verified.
                </p>
              ) : (
                scheme.official_sources.map((src) => (
                  <div
                    key={src.source_id}
                    className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-3 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-[#123B65]">
                        {src.document_name}
                      </p>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        {src.verification_status}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600">
                      Authority: {src.issuing_authority}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Version: {src.document_version} • Jurisdiction:{" "}
                      {src.applicable_jurisdiction}
                    </p>
                    <a
                      href={src.official_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1 font-semibold text-[#0F9D91] hover:underline"
                    >
                      <span>Visit Official Source</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ))
              )}
            </div>

            {scheme.rag_excerpts && scheme.rag_excerpts.length > 0 && (
              <div className="mt-4 border-t border-slate-100 pt-3">
                <p className="mb-2 text-xs font-semibold text-[#123B65]">
                  Uploaded Knowledge Base Excerpts
                </p>
                <div className="space-y-2">
                  {scheme.rag_excerpts.map((ex, i) => (
                    <a
                      key={i}
                      href={getDocumentViewUrl(ex.document_id, ex.page)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block rounded-xl border border-slate-200 bg-white p-2.5 text-xs hover:border-[#0F9D91]"
                    >
                      <div className="flex items-center justify-between font-semibold text-[#123B65]">
                        <span className="inline-flex items-center gap-1">
                          <FileText className="h-3.5 w-3.5 text-[#0F9D91]" />
                          {ex.document_name}
                        </span>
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
          </section>
        </div>
      </div>
    </div>
  );
}
