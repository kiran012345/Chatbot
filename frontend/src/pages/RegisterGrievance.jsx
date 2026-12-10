import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  FilePlus2,
} from "lucide-react";
import GrievanceForm from "../components/GrievanceForm";
import {
  submitGrievance,
  uploadGrievanceAttachments,
} from "../services/grievanceService";

export default function RegisterGrievance() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdGrievance, setCreatedGrievance] = useState(null);
  const [attachmentWarning, setAttachmentWarning] = useState("");
  const [copied, setCopied] = useState(false);

  const handleConfirmSubmit = async (payload, attachments) => {
    setSubmitting(true);
    setError("");
    setAttachmentWarning("");

    try {
      const created = await submitGrievance(payload);

      if (attachments && attachments.length > 0) {
        try {
          await uploadGrievanceAttachments(created.id, attachments);
        } catch (attErr) {
          setAttachmentWarning(
            attErr?.response?.data?.detail ||
              "Grievance registered, but one or more attachments failed to upload. You can re-upload them from Grievance Details."
          );
        }
      }

      setCreatedGrievance(created);
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Failed to submit grievance. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyTrackingId = async () => {
    if (!createdGrievance?.tracking_id) return;
    try {
      await navigator.clipboard.writeText(createdGrievance.tracking_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback ignored if clipboard unavailable
    }
  };

  if (createdGrievance) {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#123B65]">
                Grievance Registered Successfully
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Save your unique tracking ID below to monitor review progress and
                updates.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#123B65]/20 bg-[#F5F7FA] p-5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Unique Grievance Tracking ID
              </p>
              <p className="mt-1 text-2xl font-bold tracking-wider text-[#123B65]">
                {createdGrievance.tracking_id}
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyTrackingId}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#123B65] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0c2744]"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-teal-300" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copy Tracking ID</span>
                </>
              )}
            </button>
          </div>

          {attachmentWarning && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{attachmentWarning}</span>
            </div>
          )}

          {createdGrievance.ai_summary && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-[#F5F7FA] p-4 text-xs">
              <p className="font-semibold text-[#123B65]">
                AI Advisory Summary (Non-authoritative)
              </p>
              <p className="mt-1 text-slate-700">{createdGrievance.ai_summary}</p>
              {createdGrievance.ai_suggested_department && (
                <p className="mt-1 text-slate-500">
                  Suggested Review Authority:{" "}
                  {createdGrievance.ai_suggested_department}
                </p>
              )}
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to={`/grievances/track/${createdGrievance.tracking_id}`}
              className="rounded-xl bg-[#0F9D91] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b7d73]"
            >
              Track Grievance Status
            </Link>
            <Link
              to={`/grievances/${createdGrievance.id}`}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-[#123B65] hover:bg-[#F5F7FA]"
            >
              View Full Details
            </Link>
            <Link
              to="/grievances"
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-[#F5F7FA]"
            >
              Back to My Grievances
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/grievances"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#123B65] hover:text-[#0F9D91]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to My Grievances</span>
        </Link>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F9D91]/10 text-[#0F9D91]">
            <FilePlus2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#123B65]">
              Register a New Grievance
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Submit a cooperative governance, membership, scheme, or crop
              insurance complaint in your preferred language.
            </p>
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <GrievanceForm
        onSubmitConfirmed={handleConfirmSubmit}
        submitting={submitting}
      />
    </div>
  );
}
