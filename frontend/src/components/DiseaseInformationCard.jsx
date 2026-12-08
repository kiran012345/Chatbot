import { AlertTriangle, ExternalLink, ShieldCheck } from "lucide-react";

export default function DiseaseInformationCard({ item }) {
  const c = item.content || {};

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-[#123B65]/8 px-2.5 py-0.5 text-[11px] font-semibold text-[#123B65]">
            {item.crop_name}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
            <ShieldCheck className="w-3 h-3" />
            {item.verification_status}
          </span>
        </div>

        <h3 className="text-base font-bold text-[#123B65]">
          {c.disease_name || item.topic}
        </h3>

        <div className="space-y-2 text-xs text-slate-700">
          <div>
            <span className="font-bold text-[#123B65]">Visible Symptoms: </span>
            <span>{c.symptoms}</span>
          </div>
          <div>
            <span className="font-bold text-[#123B65]">Possible Causes: </span>
            <span>{c.possible_causes}</span>
          </div>
          <div>
            <span className="font-bold text-[#0F9D91]">Prevention: </span>
            <span>{c.prevention}</span>
          </div>
          <div className="rounded-xl bg-amber-50 border border-amber-200/80 p-2.5 flex items-start gap-2 text-[11px] text-amber-900">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-700" />
            <span>{c.management_guidance}</span>
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
        <span className="text-slate-500 truncate">{item.source_authority}</span>
        <a
          href={item.source_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-[#0F9D91] hover:underline shrink-0"
        >
          Official Reference
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
}
