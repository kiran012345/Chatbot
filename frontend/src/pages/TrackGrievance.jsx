import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  Download,
  FileText,
  Info,
  Loader2,
  Search,
} from "lucide-react";
import GrievanceStatusBadge from "../components/GrievanceStatusBadge";
import GrievanceTimeline from "../components/GrievanceTimeline";
import {
  downloadGrievanceAttachment,
  trackGrievanceById,
} from "../services/grievanceService";

function formatDate(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function TrackGrievance() {
  const { trackingId: routeTrackingId } = useParams();

  const [queryId, setQueryId] = useState(routeTrackingId || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const performLookup = useCallback(async (idToFind) => {
    const cleaned = (idToFind || "").trim();
    if (!cleaned) return;
    setLoading(true);
    setError("");
    try {
      const data = await trackGrievanceById(cleaned);
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Unable to locate a grievance with that tracking ID."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (routeTrackingId) {
      setQueryId(routeTrackingId);
      performLookup(routeTrackingId);
    }
  }, [routeTrackingId, performLookup]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/grievances"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#123B65] hover:text-[#0F9D91]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to My Grievances</span>
        </Link>
      </div>

      {/* Search Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-xl font-bold text-[#123B65]">
          Track Grievance Status
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Enter your unique grievance tracking ID (e.g.,{" "}
          <code>GRV-2026-000001</code>) to view live backend status and history.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            performLookup(queryId);
          }}
          className="mt-4 flex flex-wrap gap-2"
        >
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={queryId}
              onChange={(e) => setQueryId(e.target.value)}
              placeholder="Enter Tracking ID (GRV-YYYY-NNNNNN)..."
              className="w-full rounded-xl border border-slate-200 bg-[#F5F7FA] py-2.5 pr-4 pl-10 text-sm text-slate-800 focus:border-[#0F9D91] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !queryId.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F9D91] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0b7d73] disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            <span>{loading ? "Searching..." : "Track Grievance"}</span>
          </button>
        </form>
      </section>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="space-y-6">
          {/* Summary Card */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <span className="rounded-lg bg-[#123B65] px-2.5 py-1 text-xs font-bold text-white">
                  {result.tracking_id}
                </span>
                <h3 className="mt-2.5 text-lg font-bold text-[#123B65]">
                  {result.subject}
                </h3>
                <p className="mt-0.5 text-xs font-medium text-[#0F9D91]">
                  {result.category} • {result.district}, {result.state}
                </p>
              </div>
              <GrievanceStatusBadge status={result.current_status} />
            </div>

            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
              <div className="rounded-xl bg-[#F5F7FA] p-3">
                <p className="flex items-center gap-1.5 font-semibold text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  Submitted Date
                </p>
                <p className="mt-1 font-medium text-slate-800">
                  {formatDate(result.created_at)}
                </p>
              </div>

              <div className="rounded-xl bg-[#F5F7FA] p-3">
                <p className="flex items-center gap-1.5 font-semibold text-slate-500">
                  <Building2 className="h-3.5 w-3.5 text-[#0F9D91]" />
                  Assigned Authority
                </p>
                <p className="mt-1 font-medium text-slate-800">
                  {result.assigned_department || "Pending assignment"}
                  {result.assigned_officer ? ` (${result.assigned_officer})` : ""}
                </p>
              </div>

              <div className="rounded-xl bg-[#F5F7FA] p-3">
                <p className="font-semibold text-slate-500">Latest Update</p>
                <p className="mt-1 font-medium text-slate-800">
                  {result.latest_update?.remarks || "Submitted"}
                </p>
              </div>
            </div>

            {result.current_status === "Rejected" && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900">
                <p className="font-bold">Rejection Reason &amp; Next Steps</p>
                <p className="mt-1">
                  {result.resolution_remarks ||
                    result.latest_update?.remarks ||
                    "No rejection remark recorded."}
                </p>
                <p className="mt-2 text-rose-800">
                  Next steps: Review any missing documentation noted above, consult
                  the AI Legal Assistant for escalation rules, or submit a new
                  grievance with corrected supporting documents.
                </p>
              </div>
            )}

            {result.resolution_remarks && result.current_status !== "Rejected" && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <div>
                  <p className="font-bold">Resolution Remarks</p>
                  <p className="mt-1">{result.resolution_remarks}</p>
                </div>
              </div>
            )}
          </section>

          {/* Status Timeline */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="mb-4 text-base font-bold text-[#123B65]">
              Grievance Status Timeline
            </h3>
            <GrievanceTimeline history={result.history} />
          </section>

          {/* Attachments (only when authorized owner/admin) */}
          {result.can_view_attachments && result.attachments?.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h3 className="mb-3 text-base font-bold text-[#123B65]">
                Attached Supporting Files
              </h3>
              <div className="flex flex-wrap gap-2">
                {result.attachments.map((att) => (
                  <button
                    key={att.id}
                    type="button"
                    onClick={() =>
                      downloadGrievanceAttachment(
                        result.id,
                        att.id,
                        att.original_filename
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs font-semibold text-[#123B65] hover:border-[#0F9D91]"
                  >
                    <FileText className="h-3.5 w-3.5 text-[#0F9D91]" />
                    <span>{att.original_filename}</span>
                    <Download className="h-3.5 w-3.5" />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
