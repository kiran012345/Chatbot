import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Download,
  FileSpreadsheet,
  FileText,
  RefreshCw,
} from "lucide-react";
import AdminAnalyticsShell from "../components/analytics/AdminAnalyticsShell";
import ReportFilters from "../components/analytics/ReportFilters";
import {
  fetchChatbotAnalytics,
  fetchLanguageAnalytics,
} from "../services/analyticsService";
import {
  downloadReportCSV,
  downloadReportPDF,
  fetchGrievanceReport,
  fetchSchemeReport,
} from "../services/reportService";

const REPORT_TYPES = [
  { key: "grievances", label: "Grievance Report" },
  { key: "schemes", label: "Schemes Engagement Report" },
  { key: "chatbot", label: "AI Chatbot & Multilingual Report" },
];

const INITIAL_FILTERS = {
  startDate: "",
  endDate: "",
  category: "",
  status: "",
  state: "",
  district: "",
};

function ReportsContent() {
  const [reportType, setReportType] = useState("grievances");
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [grievanceReport, setGrievanceReport] = useState(null);
  const [schemeReport, setSchemeReport] = useState(null);
  const [chatbotPreview, setChatbotPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState("");
  const [error, setError] = useState("");

  const invalidDates =
    Boolean(filters.startDate) &&
    Boolean(filters.endDate) &&
    filters.startDate > filters.endDate;

  const queryParams = {
    start_date: filters.startDate || undefined,
    end_date: filters.endDate || undefined,
    category: filters.category || undefined,
    status: filters.status || undefined,
    state: filters.state || undefined,
    district: filters.district || undefined,
  };

  const loadPreview = useCallback(async () => {
    if (invalidDates) return;
    setLoading(true);
    setError("");
    try {
      if (reportType === "grievances") {
        const res = await fetchGrievanceReport(queryParams);
        setGrievanceReport(res);
      } else if (reportType === "schemes") {
        const res = await fetchSchemeReport({
          start_date: filters.startDate || undefined,
          end_date: filters.endDate || undefined,
        });
        setSchemeReport(res);
      } else if (reportType === "chatbot") {
        const dateOnly = {
          start_date: filters.startDate || undefined,
          end_date: filters.endDate || undefined,
        };
        const [ch, la] = await Promise.all([
          fetchChatbotAnalytics(dateOnly),
          fetchLanguageAnalytics(dateOnly),
        ]);
        setChatbotPreview({ chatbot: ch, languages: la });
      }
    } catch (err) {
      setError(err?.message || "Failed to load report preview.");
    } finally {
      setLoading(false);
    }
  }, [
    reportType,
    filters.startDate,
    filters.endDate,
    filters.category,
    filters.status,
    filters.state,
    filters.district,
    invalidDates,
  ]);

  useEffect(() => {
    loadPreview();
  }, [loadPreview]);

  const handleExportCSV = async () => {
    setError("");
    setExporting("csv");
    try {
      await downloadReportCSV({ ...queryParams, report_type: reportType });
    } catch (err) {
      setError(err?.message || "CSV export failed.");
    } finally {
      setExporting("");
    }
  };

  const handleExportPDF = async () => {
    setError("");
    setExporting("pdf");
    try {
      await downloadReportPDF({ ...queryParams, report_type: reportType });
    } catch (err) {
      setError(err?.message || "PDF export failed.");
    } finally {
      setExporting("");
    }
  };

  return (
    <div className="space-y-6">
      {/* Report Type Selector & Export Actions */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {REPORT_TYPES.map((rt) => (
            <button
              key={rt.key}
              type="button"
              onClick={() => setReportType(rt.key)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                reportType === rt.key
                  ? "bg-[#123B65] text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {rt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadPreview}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            disabled={Boolean(exporting) || invalidDates}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F9D91] hover:bg-[#0c857b] text-white text-xs font-semibold shadow-sm disabled:opacity-60"
          >
            <FileSpreadsheet className="w-4 h-4" />
            {exporting === "csv" ? "Exporting CSV..." : "Download CSV"}
          </button>

          <button
            type="button"
            onClick={handleExportPDF}
            disabled={Boolean(exporting) || invalidDates}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#123B65] hover:bg-[#0e2e4f] text-white text-xs font-semibold shadow-sm disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            {exporting === "pdf" ? "Generating PDF..." : "Download PDF"}
          </button>
        </div>
      </div>

      <ReportFilters
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(INITIAL_FILTERS)}
        showGrievanceFilters={reportType === "grievances"}
      />

      {invalidDates ? (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-4 text-sm">
          Start date cannot be after end date. Please adjust the filter range.
        </div>
      ) : null}

      {error ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-4 flex items-center gap-3 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Grievance Preview */}
      {reportType === "grievances" && grievanceReport ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#123B65]">
                {grievanceReport.report_title}
              </h3>
              <p className="text-xs text-slate-500">
                Generated at {grievanceReport.generated_at} — Anonymized tracking records (citizen names & private text omitted)
              </p>
            </div>
            <div className="flex flex-wrap gap-3 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-semibold text-slate-700">
                Total: {grievanceReport.summary?.total_grievances ?? 0}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 font-semibold text-emerald-700">
                Resolved: {grievanceReport.summary?.resolved_grievances ?? 0}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-teal-50 font-semibold text-[#0F9D91]">
                Rate:{" "}
                {grievanceReport.summary?.resolution_rate !== null &&
                grievanceReport.summary?.resolution_rate !== undefined
                  ? `${grievanceReport.summary.resolution_rate}%`
                  : "N/A"}
              </span>
            </div>
          </div>

          {grievanceReport.rows.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No grievances match the selected filters.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2.5 px-3">Tracking ID</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">State</th>
                    <th className="py-2.5 px-3">District</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Language</th>
                    <th className="py-2.5 px-3">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {grievanceReport.rows.map((r) => (
                    <tr key={r.tracking_id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-mono font-semibold text-[#123B65]">
                        {r.tracking_id}
                      </td>
                      <td className="py-2.5 px-3">{r.category}</td>
                      <td className="py-2.5 px-3">{r.state}</td>
                      <td className="py-2.5 px-3">{r.district}</td>
                      <td className="py-2.5 px-3 font-semibold">{r.current_status}</td>
                      <td className="py-2.5 px-3 uppercase">{r.preferred_language}</td>
                      <td className="py-2.5 px-3 text-slate-500">{r.created_at}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      {/* Scheme Report Preview */}
      {reportType === "schemes" && schemeReport ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
          <div>
            <h3 className="text-base font-bold text-[#123B65]">
              {schemeReport.report_title}
            </h3>
            <p className="text-xs text-slate-500">
              {schemeReport.disclaimer}
            </p>
          </div>
          {!schemeReport.rows || schemeReport.rows.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No scheme views or eligibility checks recorded in this timeframe yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2.5 px-3">Scheme Name</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3 text-right">Views</th>
                    <th className="py-2.5 px-3 text-right">Eligibility Checks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {schemeReport.rows.map((row) => (
                    <tr key={row.scheme_id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-semibold text-[#123B65]">
                        {row.scheme_name}
                      </td>
                      <td className="py-2.5 px-3">{row.category}</td>
                      <td className="py-2.5 px-3 text-right font-semibold">{row.views}</td>
                      <td className="py-2.5 px-3 text-right font-semibold text-[#0F9D91]">
                        {row.eligibility_checks}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      {reportType === "chatbot" && chatbotPreview ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#123B65]">
                AI Chatbot &amp; Multilingual Usage Summary
              </h3>
              <p className="text-xs text-slate-500">
                Aggregated AI &amp; language statistics without private chat messages or audio.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-semibold text-slate-700">
                Total Questions: {chatbotPreview.chatbot?.total_questions ?? 0}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-teal-50 font-semibold text-[#0F9D91]">
                RAG Answered: {chatbotPreview.chatbot?.rag_answered_count ?? 0}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-rose-50 font-semibold text-rose-700">
                Errors: {chatbotPreview.chatbot?.error_count ?? 0}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 px-3">Language</th>
                  <th className="py-2.5 px-3 text-right">Total Interactions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(chatbotPreview.languages?.interactions_by_language || []).map((row) => (
                  <tr key={row.label} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-medium text-slate-700">{row.label}</td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[#123B65]">{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function Reports() {
  return (
    <AdminAnalyticsShell
      title="Administrative Reports & Exports"
      subtitle="Generate, filter, preview, and download anonymized CSV and PDF reports for cooperative governance audits."
    >
      <ReportsContent />
    </AdminAnalyticsShell>
  );
}
