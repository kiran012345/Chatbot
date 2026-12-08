import { CheckCircle2, Info, Sparkles } from "lucide-react";
import AgricultureSourceCitation from "./AgricultureSourceCitation";

const SECTION_LABELS = [
  ["growing_conditions", "Suitable Growing Conditions"],
  ["land_preparation", "Land Preparation"],
  ["sowing_considerations", "Sowing Considerations"],
  ["irrigation_considerations", "Irrigation Considerations"],
  ["nutrient_management", "Nutrient Management"],
  ["common_problems", "Common Crop Problems"],
  ["harvesting_considerations", "Harvesting Considerations"],
];

export default function CropAdvisoryCard({ advisory }) {
  if (!advisory) return null;
  const content = advisory.advisory_content || {};

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 border border-teal-200 px-2.5 py-0.5 text-[11px] font-semibold text-[#0F9D91]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {advisory.verification_status}
          </span>
          <h2 className="text-lg font-bold text-[#123B65] mt-1.5">
            {advisory.advisory_title}
          </h2>
          {content.context_summary ? (
            <p className="text-xs text-slate-500 mt-1">{content.context_summary}</p>
          ) : null}
        </div>
        <span className="text-[11px] text-slate-400">
          Verified: {advisory.last_verified_at}
        </span>
      </div>

      <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <p>{content.location_note || advisory.guidance_disclaimer}</p>
        </div>
      </div>

      {Array.isArray(content.cultivation_stages) &&
      content.cultivation_stages.length > 0 ? (
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">
            General Cultivation Stages
          </h3>
          <div className="flex flex-wrap gap-2">
            {content.cultivation_stages.map((st, idx) => (
              <span
                key={idx}
                className="rounded-xl bg-[#F5F7FA] border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#123B65]"
              >
                {idx + 1}. {st}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {SECTION_LABELS.map(([key, title]) =>
          content[key] ? (
            <div
              key={key}
              className="rounded-xl bg-[#F5F7FA] border border-slate-200/70 p-4 space-y-1"
            >
              <h4 className="text-xs font-bold text-[#123B65]">{title}</h4>
              <p className="text-xs text-slate-700 leading-relaxed">
                {content[key]}
              </p>
            </div>
          ) : null
        )}
      </div>

      {advisory.ai_tailored_note ? (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 space-y-1.5">
          <p className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-indigo-700" />
            AI-Generated Context Note (Consult Local KVK Before Field Application)
          </p>
          <p className="text-xs text-slate-800 whitespace-pre-line leading-relaxed">
            {advisory.ai_tailored_note}
          </p>
        </div>
      ) : null}

      <AgricultureSourceCitation citations={advisory.rag_citations} />

      {advisory.source_id ? (
        <p className="text-[11px] text-slate-500">
          Reference Authority: {advisory.source_id}
        </p>
      ) : null}
    </div>
  );
}
