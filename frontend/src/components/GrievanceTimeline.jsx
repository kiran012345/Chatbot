import { CheckCircle2, Lock } from "lucide-react";
import GrievanceStatusBadge from "./GrievanceStatusBadge";

function formatDate(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/**
 * Vertical timeline backed strictly by database history records.
 */
export default function GrievanceTimeline({ history = [] }) {
  if (!history.length) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-[#F5F7FA] p-4 text-xs text-slate-500">
        No status history entries recorded yet.
      </div>
    );
  }

  return (
    <ol className="relative space-y-5 border-l-2 border-[#0F9D91]/30 pl-6">
      {history.map((item, idx) => (
        <li key={item.id || idx} className="relative">
          <span className="absolute -left-[31px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#0F9D91] text-white ring-4 ring-white">
            <CheckCircle2 className="h-2.5 w-2.5" />
          </span>

          <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <GrievanceStatusBadge status={item.new_status} />
                {item.previous_status && item.previous_status !== item.new_status && (
                  <span className="text-[11px] text-slate-500">
                    from {item.previous_status}
                  </span>
                )}
                {item.visibility === "internal" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200">
                    <Lock className="h-2.5 w-2.5" />
                    Internal Note
                  </span>
                )}
              </div>

              <span className="text-[11px] text-slate-400">
                {formatDate(item.created_at)}
              </span>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              {item.remarks}
            </p>

            <p className="mt-1.5 text-[11px] text-slate-400">
              Updated by: {item.updated_by}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
