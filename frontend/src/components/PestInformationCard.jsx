import { Bug, ExternalLink, Leaf, ShieldCheck } from "lucide-react";

export default function PestInformationCard({ item }) {
  const c = item.content || {};

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-[#123B65]/8 px-2.5 py-0.5 text-[11px] font-semibold text-[#123B65]">
            {item.crop_name}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 border border-teal-200 px-2.5 py-0.5 text-[10px] font-semibold text-[#0F9D91]">
            <ShieldCheck className="w-3 h-3" />
            IPM Priority Guidance
          </span>
        </div>

        <h3 className="text-base font-bold text-[#123B65] flex items-center gap-2">
          <Bug className="w-4 h-4 text-[#0F9D91] shrink-0" />
          <span>{c.pest_name || item.topic}</span>
        </h3>

        <div className="space-y-2 text-xs text-slate-700">
          <div>
            <span className="font-bold text-[#123B65]">Visible Symptoms: </span>
            <span>{c.symptoms}</span>
          </div>
          <div>
            <span className="font-bold text-[#0F9D91]">1. Prevention: </span>
            <span>{c.prevention}</span>
          </div>
          <div>
            <span className="font-bold text-[#123B65]">2. Cultural Practices: </span>
            <span>{c.cultural_practices}</span>
          </div>
          <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/70 p-2.5 flex items-start gap-2">
            <Leaf className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-emerald-900">3. Biological Control: </span>
              <span>{c.biological_control}</span>
            </div>
          </div>
          <div>
            <span className="font-bold text-[#123B65]">4. IPM &amp; Expert Guidance: </span>
            <span>{c.ipm_guidance}</span>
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
