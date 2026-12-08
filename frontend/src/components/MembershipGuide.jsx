import { ExternalLink, FileText, Info } from "lucide-react";
import { getDocumentViewUrl } from "../services/documentService";

export default function MembershipGuide({ guide }) {
  if (!guide) return null;

  return (
    <div className="space-y-6">
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-900">
        <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">
            {guide.jurisdiction_name} — {guide.society_type}
          </p>
          <p className="mt-0.5">{guide.guidance_disclaimer}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(guide.sections || []).map((sec) => (
          <div
            key={sec.title}
            className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-2.5"
          >
            <h3 className="text-sm font-bold text-[#123B65]">{sec.title}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{sec.content}</p>
            {sec.points && sec.points.length > 0 ? (
              <ul className="space-y-1 pt-1">
                {sec.points.map((pt, i) => (
                  <li key={i} className="text-xs text-slate-700 flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#0F9D91] shrink-0" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ))}
      </div>

      {/* RAG Excerpts & Official Sources */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
          <h3 className="text-sm font-bold text-[#123B65] mb-2">
            Retrieved Official Document Excerpts (RAG)
          </h3>
          {!guide.rag_excerpts || guide.rag_excerpts.length === 0 ? (
            <p className="text-xs text-slate-500">
              No uploaded PDF excerpts matched this specific query yet. General statutory guidance is displayed above.
            </p>
          ) : (
            <div className="space-y-3">
              {guide.rag_excerpts.map((ex, idx) => (
                <div
                  key={`${ex.document_id}-${idx}`}
                  className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <a
                      href={getDocumentViewUrl(ex.document_id, ex.page)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-[#123B65] hover:text-[#0F9D91] hover:underline"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>
                        {ex.document_name} (p. {ex.page})
                      </span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <p className="text-slate-600 leading-relaxed">{ex.text}...</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
          <h3 className="text-sm font-bold text-[#123B65] mb-2">
            Official Registrar &amp; Statutory Sources
          </h3>
          {!guide.official_sources || guide.official_sources.length === 0 ? (
            <p className="text-xs text-slate-500">
              Check your State Registrar of Cooperative Societies portal or the Central Registrar portal (crcs.gov.in) for authoritative state rules.
            </p>
          ) : (
            <div className="space-y-2.5">
              {guide.official_sources.map((src, i) => (
                <a
                  key={i}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-xl border border-slate-200 p-3 hover:border-[#0F9D91] transition-colors"
                >
                  <p className="text-xs font-bold text-[#123B65] flex items-center gap-1.5">
                    <span>{src.title}</span>
                    <ExternalLink className="w-3 h-3 text-[#0F9D91]" />
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {src.authority} • Verified: {src.last_verified_date}
                  </p>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
