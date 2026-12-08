import {
  CheckCircle2,
  Clock,
  Eye,
  FileCheck2,
  Loader2,
  UserCheck,
  XCircle,
} from "lucide-react";

const STATUS_STYLES = {
  Submitted: {
    classes: "bg-slate-100 text-slate-700 ring-slate-200",
    icon: Clock,
  },
  "Under Review": {
    classes: "bg-amber-50 text-amber-800 ring-amber-200",
    icon: Eye,
  },
  Assigned: {
    classes: "bg-sky-50 text-sky-800 ring-sky-200",
    icon: UserCheck,
  },
  "In Progress": {
    classes: "bg-[#123B65]/10 text-[#123B65] ring-[#123B65]/20",
    icon: Loader2,
  },
  Resolved: {
    classes: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    icon: CheckCircle2,
  },
  Rejected: {
    classes: "bg-rose-50 text-rose-700 ring-rose-200",
    icon: XCircle,
  },
  Closed: {
    classes: "bg-slate-200/70 text-slate-700 ring-slate-300",
    icon: FileCheck2,
  },
};

export default function GrievanceStatusBadge({ status }) {
  const cfg = STATUS_STYLES[status] || STATUS_STYLES.Submitted;
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${cfg.classes}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{status}</span>
    </span>
  );
}
