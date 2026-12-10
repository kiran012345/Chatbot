import { AlertTriangle, CheckCircle2, Clock, XCircle } from "lucide-react";

export default function VerificationBadge({
  status = "Unverified",
  isDemoRecord = false,
}) {
  if (status === "Verified") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Verified Record
      </span>
    );
  }
  if (status === "Pending Verification") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
        <Clock className="w-3.5 h-3.5" />
        Pending Verification
      </span>
    );
  }
  if (status === "Rejected") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
        <XCircle className="w-3.5 h-3.5" />
        Verification Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
      {isDemoRecord ? "Unverified (Demo Entry)" : "Unverified Record"}
    </span>
  );
}
