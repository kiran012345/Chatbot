import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Download,
  FileText,
  Loader2,
  Sparkles,
} from "lucide-react";
import GrievanceAttachmentUpload from "../components/GrievanceAttachmentUpload";
import GrievanceStatusBadge from "../components/GrievanceStatusBadge";
import GrievanceTimeline from "../components/GrievanceTimeline";
import {
  downloadGrievanceAttachment,
  getGrievanceDetails,
  uploadGrievanceAttachments,
} from "../services/grievanceService";

export default function GrievanceDetails() {
  const { grievanceId } = useParams();

  const [grievance, setGrievance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [newFiles, setNewFiles] = useState([]);
  const [uploading, setUploading] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getGrievanceDetails(grievanceId);
      setGrievance(data);
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Unable to load grievance details."
      );
    } finally {
      setLoading(false);
    }
  }, [grievanceId]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handleUploadMore = async () => {
    if (!newFiles.length || uploading) return;
    setUploading(true);
    setError("");
    try {
      await uploadGrievanceAttachments(grievanceId, newFiles);
      setNewFiles([]);
      await loadDetails();
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Failed to upload attachment."
      );
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin text-[#0F9D91]" />
        <span>Loading grievance details...</span>
      </div>
    );
  }

  if (error && !grievance) {
    return (
      <div className="space-y-4 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-xs text-rose-800">
        <p className="font-semibold">{error}</p>
        <Link
          to="/grievances"
          className="inline-flex items-center gap-1.5 font-semibold text-[#123B65] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to My Grievances</span>
        </Link>
      </div>
    );
  }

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

        <Link
          to={`/grievances/track/${grievance.tracking_id}`}
          className="text-xs font-semibold text-[#0F9D91] hover:underline"
        >
          Public Tracking View →
        </Link>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Details Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <span className="rounded-lg bg-[#123B65] px-2.5 py-1 text-xs font-bold text-white">
              {grievance.tracking_id}
            </span>
            <h2 className="mt-2.5 text-xl font-bold text-[#123B65]">
              {grievance.subject}
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              {grievance.category} •{" "}
              {grievance.village ? `${grievance.village}, ` : ""}
              {grievance.district}, {grievance.state}
              {grievance.society_name ? ` • ${grievance.society_name}` : ""}
            </p>
          </div>
          <GrievanceStatusBadge status={grievance.current_status} />
        </div>

        <div className="mt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Original Complaint Description ({grievance.preferred_language.toUpperCase()})
          </h3>
          <p className="mt-2 whitespace-pre-line rounded-xl bg-[#F5F7FA] p-4 text-sm leading-relaxed text-slate-800">
            {grievance.description}
          </p>
        </div>

        <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-3.5">
            <p className="flex items-center gap-1.5 font-semibold text-slate-500">
              <Building2 className="h-4 w-4 text-[#0F9D91]" />
              Assigned Authority
            </p>
            <p className="mt-1 font-semibold text-[#123B65]">
              {grievance.assigned_department || "Pending assignment"}
              {grievance.assigned_officer ? ` (${grievance.assigned_officer})` : ""}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-3.5">
            <p className="font-semibold text-slate-500">Resolution Remarks</p>
            <p className="mt-1 text-slate-700">
              {grievance.resolution_remarks || "No resolution remarks posted yet."}
            </p>
          </div>
        </div>

        {grievance.ai_summary && (
          <div className="mt-4 rounded-xl border border-[#0F9D91]/25 bg-[#0F9D91]/5 p-4 text-xs">
            <p className="flex items-center gap-1.5 font-bold text-[#123B65]">
              <Sparkles className="h-4 w-4 text-[#0F9D91]" />
              <span>AI Advisory Analysis (Non-authoritative)</span>
            </p>
            <p className="mt-1 text-slate-700">{grievance.ai_summary}</p>
            <p className="mt-1 text-slate-500">
              Suggested Category: {grievance.ai_suggested_category || "—"} •
              Suggested Authority: {grievance.ai_suggested_department || "—"} •
              Confidence: {grievance.ai_confidence || "—"}
            </p>
          </div>
        )}
      </section>

      {/* Attachments */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-base font-bold text-[#123B65]">
          Supporting Documents &amp; Attachments
        </h3>

        {grievance.attachments?.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {grievance.attachments.map((att) => (
              <button
                key={att.id}
                type="button"
                onClick={() =>
                  downloadGrievanceAttachment(
                    grievance.id,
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
        ) : (
          <p className="text-xs text-slate-500">No attachments uploaded yet.</p>
        )}

        <div className="border-t border-slate-100 pt-4">
          <GrievanceAttachmentUpload
            files={newFiles}
            onChange={setNewFiles}
            label="Add Additional Supporting Files"
          />
          {newFiles.length > 0 && (
            <button
              type="button"
              disabled={uploading}
              onClick={handleUploadMore}
              className="mt-3 rounded-xl bg-[#0F9D91] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b7d73] disabled:opacity-50"
            >
              {uploading ? "Uploading..." : `Upload ${newFiles.length} File(s)`}
            </button>
          )}
        </div>
      </section>

      {/* Status History */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="mb-4 text-base font-bold text-[#123B65]">
          Status History Timeline
        </h3>
        <GrievanceTimeline history={grievance.history} />
      </section>
    </div>
  );
}
