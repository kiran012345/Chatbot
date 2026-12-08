import { ExternalLink, FileText } from "lucide-react";
import { getDocumentViewUrl } from "../services/documentService";

export default function AgricultureSourceCitation({ citations = [], title = "Sources & Document Citations (RAG)" }) {
  if (!citations || citations.length === 0) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
      <p className="text-xs font-bold text-[#123B65]">{title}</p>
      <div className="flex flex-wrap gap-2">
        {citations.map((src, idx) => {
          const href = src.document_id
            ? getDocumentViewUrl(src.document_id, src.page)
            : src.url;
          return href ? (
            <a
              key={`${src.document_name}-${idx}`}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F5F7FA] px-2.5 py-1.5 text-[11px] font-semibold text-[#123B65] hover:border-[#0F9D91]"
            >
              <FileText className="w-3.5 h-3.5 text-[#0F9D91]" />
              <span>
                {src.document_name}
                {src.page ? ` (Page ${src.page})` : ""}
              </span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </a>
          ) : (
            <span
              key={`${src.document_name}-${idx}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F5F7FA] px-2.5 py-1.5 text-[11px] font-semibold text-slate-700"
            >
              <FileText className="w-3.5 h-3.5 text-[#0F9D91]" />
              <span>{src.document_name}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
