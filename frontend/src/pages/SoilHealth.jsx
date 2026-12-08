import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FlaskConical,
  Info,
} from "lucide-react";
import AgricultureSourceCitation from "../components/AgricultureSourceCitation";
import SoilHealthForm from "../components/SoilHealthForm";
import { useAppContext } from "../context/AppContext";
import {
  analyzeSoilHealth,
  fetchSoilHealthGuidance,
} from "../services/agricultureService";

export default function SoilHealth() {
  const { language } = useAppContext();

  const [guidance, setGuidance] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchSoilHealthGuidance()
      .then((res) => setGuidance(res))
      .catch(() => {});
  }, []);

  const handleAnalyze = async (payload) => {
    setError("");
    setAnalyzing(true);
    try {
      const res = await analyzeSoilHealth({
        ...payload,
        language: language === "auto" ? "en" : language,
      });
      setAnalysis(res);
    } catch (err) {
      setError(err?.message || "Unable to analyze soil parameters.");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/agriculture"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F9D91] hover:underline mb-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Agricultural Assistance
        </Link>
        <h1 className="text-xl sm:text-2xl font-bold text-[#123B65] flex items-center gap-2">
          <FlaskConical className="w-6 h-6 text-[#0F9D91]" />
          Soil Health &amp; Balanced Fertilizer Guidance
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
          Educational Soil Health Card interpretation, soil types, composting, and sustainable organic matter management.
        </p>
      </div>

      <SoilHealthForm onAnalyze={handleAnalyze} loading={analyzing} />

      {error ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-4 flex items-center gap-2 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {analysis ? (
        <div className="bg-white rounded-2xl border border-[#0F9D91]/40 shadow-sm p-6 space-y-4">
          <h2 className="text-base font-bold text-[#123B65]">
            Educational Soil Parameter Interpretation
          </h2>

          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>{analysis.exact_dosage_disclaimer}</span>
          </div>

          <div className="rounded-xl bg-[#F5F7FA] p-4 text-xs space-y-1">
            <p className="font-bold text-[#123B65]">Soil pH Interpretation</p>
            <p className="text-slate-700 leading-relaxed">{analysis.ph_interpretation}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl border border-slate-200 p-4 space-y-2">
              <p className="font-bold text-[#123B65]">Nutrient Observations</p>
              <ul className="space-y-1.5 text-slate-700">
                {(analysis.nutrient_observations || []).map((obs, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0F9D91] shrink-0 mt-0.5" />
                    <span>{obs}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 p-4 space-y-2">
              <p className="font-bold text-[#123B65]">Educational Recommendations</p>
              <ul className="space-y-1.5 text-slate-700">
                {(analysis.educational_recommendations || []).map((rec, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#123B65] shrink-0 mt-0.5" />
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <AgricultureSourceCitation citations={analysis.rag_citations} />
        </div>
      ) : null}

      {/* Educational Soil Health Cards & Practices */}
      {guidance ? (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-3">
            <h2 className="text-base font-bold text-[#123B65]">
              Soil Health Card Scheme &amp; Organic Practices
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {guidance.soil_health_card_overview}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
              {(guidance.composting_practices || []).map((cp, idx) => (
                <div key={idx} className="rounded-xl bg-[#F5F7FA] p-3.5 text-xs text-slate-700">
                  {cp}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(guidance.soil_types || []).map((st) => (
              <div
                key={st.name}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 space-y-1.5"
              >
                <h3 className="text-sm font-bold text-[#123B65]">{st.name}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {st.characteristics}
                </p>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-2.5">
            <h3 className="text-sm font-bold text-[#123B65]">
              Official Soil Testing &amp; ICAR Resources
            </h3>
            <div className="flex flex-wrap gap-3">
              {(guidance.official_resources || []).map((res, i) => (
                <a
                  key={i}
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-xs font-semibold text-[#123B65] hover:border-[#0F9D91]"
                >
                  <span>{res.title}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#0F9D91]" />
                </a>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
