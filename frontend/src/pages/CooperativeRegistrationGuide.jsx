import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  ExternalLink,
  FileText,
  Info,
  Loader2,
  Scale,
} from "lucide-react";
import {
  COOPERATIVE_CATEGORIES,
  getLocalizedCategoryName,
} from "../config/cooperativeI18n";
import { useAppContext } from "../context/AppContext";
import { getDocumentViewUrl } from "../services/documentService";
import {
  fetchLegalJurisdictions,
  generateRegistrationGuide,
} from "../services/legalService";

export default function CooperativeRegistrationGuide() {
  const { language } = useAppContext();

  const [jurisdictions, setJurisdictions] = useState([]);
  const [jurisdictionId, setJurisdictionId] = useState("central-mscs");
  const [societyType, setSocietyType] = useState(COOPERATIVE_CATEGORIES[0]);
  const [guide, setGuide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
      const res = await generateRegistrationGuide({
        jurisdictionId,
        societyType,
        language: language === "auto" ? "en" : language,
      });
      setGuide(res);
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Unable to load cooperative registration guidance."
      );
    } finally {
      setLoading(false);
    }
  }, [jurisdictionId, societyType, language]);

  useEffect(() => {
    loadGuide();
  }, [loadGuide]);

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
            <BookOpen className="w-6 h-6 text-[#0F9D91]" />
            How to Register a Cooperative Society
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Step-by-step educational overview distinguishing Multi-State (CRCS) and State Cooperative Acts, powered by the Task 6 Knowledge Base.
          </p>
        </div>

        <Link
          to="/laws"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-[#123B65]"
        >
          <Scale className="w-3.5 h-3.5 text-[#0F9D91]" />
          Open Full Cooperative Laws Module
        </Link>
      </div>

      {/* Jurisdiction & Society Type Selector */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Select Jurisdiction (Central Multi-State vs State Act)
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
            {COOPERATIVE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {getLocalizedCategoryName(cat, language)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-900">
        <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">
            Educational Guidance — Not a Universal Legal Procedure
          </p>
          <p className="mt-0.5">
            Registration forms, statutory fees, minimum promoter numbers, and deadlines vary across States and society categories. Multi-State cooperatives spanning more than one State are governed by the Multi-State Cooperative Societies Act, 2002 (CRCS), whereas single-State societies follow the respective State Cooperative Societies Act.
          </p>
        </div>
      </div>

      {error ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-4 flex items-center gap-2.5 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 flex items-center justify-center gap-3 text-sm text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin text-[#0F9D91]" />
          <span>Loading jurisdiction registration guidance...</span>
        </div>
      ) : guide ? (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[#0F9D91]">
              {guide.jurisdiction?.name}
            </p>
            <p className="text-sm font-semibold text-[#123B65] mt-1">
              {guide.legal_framework_note}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Competent Authority: {guide.jurisdiction?.competent_authority}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(guide.steps || []).map((st) => (
              <div
                key={st.step_number}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-2"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#123B65] text-white text-xs font-bold shrink-0">
                    {st.step_number}
                  </span>
                  <h3 className="text-sm font-bold text-[#123B65]">{st.title}</h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {st.general_guidance}
                </p>
                {st.jurisdiction_specific_guidance ? (
                  <p className="text-xs text-[#0F9D91] bg-teal-50/70 border border-teal-200/60 rounded-xl p-2.5">
                    {st.jurisdiction_specific_guidance}
                  </p>
                ) : null}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-2.5">
              <h3 className="text-sm font-bold text-[#123B65]">
                Verified Official Registrar Links
              </h3>
              {(guide.official_sources || []).map((src, i) => (
                <a
                  key={i}
                  href={src.official_url || src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-xl border border-slate-200 p-3 hover:border-[#0F9D91] text-xs"
                >
                  <p className="font-bold text-[#123B65] flex items-center gap-1.5">
                    <span>{src.document_name || src.title}</span>
                    <ExternalLink className="w-3 h-3 text-[#0F9D91]" />
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {src.issuing_authority || src.authority} • Verified: {src.last_verified_date}
                  </p>
                </a>
              ))}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-2.5">
              <h3 className="text-sm font-bold text-[#123B65]">
                Cited Knowledge Base Documents (RAG)
              </h3>
              {!guide.rag_sources || guide.rag_sources.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Upload state/central registration PDFs in Knowledge Base to view cited document pages here.
                </p>
              ) : (
                guide.rag_sources.map((src, idx) => (
                  <a
                    key={idx}
                    href={getDocumentViewUrl(src.document_id, src.page)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs font-semibold text-[#123B65] hover:border-[#0F9D91]"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-[#0F9D91]" />
                      {src.document_name} (Page {src.page})
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
