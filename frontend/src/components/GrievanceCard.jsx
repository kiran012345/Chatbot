import { Link } from "react-router-dom";
import { ArrowRight, Calendar, MapPin } from "lucide-react";
import GrievanceStatusBadge from "./GrievanceStatusBadge";

function formatDate(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString([], { dateStyle: "medium" });
}

export default function GrievanceCard({ grievance }) {
  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-[#0F9D91]/50 hover:shadow-sm">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-lg bg-[#123B65] px-2.5 py-1 text-[11px] font-bold tracking-wide text-white">
            {grievance.tracking_id}
          </span>
          <GrievanceStatusBadge status={grievance.current_status} />
        </div>

        <h3 className="mt-3 text-base font-bold text-[#123B65]">
          {grievance.subject}
        </h3>

        <p className="mt-1 text-xs font-medium text-[#0F9D91]">
          {grievance.category}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-[#0F9D91]" />
            {grievance.district}, {grievance.state}
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            {formatDate(grievance.created_at)}
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="truncate text-[11px] text-slate-500">
          {grievance.assigned_department
            ? `Dept: ${grievance.assigned_department}`
            : "Pending department assignment"}
        </span>

        <Link
          to={`/grievances/${grievance.id}`}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#0F9D91] hover:text-[#0b7d73]"
        >
          <span>View Details</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
