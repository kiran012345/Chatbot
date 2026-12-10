import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Clock,
  FileText,
  Languages,
  Megaphone,
  MessageSquare,
  Mic,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import AdminAnalyticsShell from "../components/analytics/AdminAnalyticsShell";
import DateRangeFilter, {
  computePresetDates,
} from "../components/analytics/DateRangeFilter";
import KPICard from "../components/analytics/KPICard";
import LanguageChart from "../components/analytics/LanguageChart";
import TrendChart from "../components/analytics/TrendChart";
import {
  fetchAnalyticsOverview,
  fetchLanguageAnalytics,
  fetchNotificationAnalytics,
  fetchTrendsAnalytics,
  fetchVoiceAnalytics,
} from "../services/analyticsService";

function OverviewContent() {
  const initialDates = computePresetDates("30d");
  const [dateState, setDateState] = useState({
    preset: "30d",
    startDate: initialDates.startDate,
    endDate: initialDates.endDate,
  });

  const [overview, setOverview] = useState(null);
  const [trends, setTrends] = useState(null);
  const [languages, setLanguages] = useState(null);
  const [voice, setVoice] = useState(null);
  const [notifications, setNotifications] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const invalidCustomRange =
    Boolean(dateState.startDate) &&
    Boolean(dateState.endDate) &&
    dateState.startDate > dateState.endDate;

  const loadData = useCallback(async () => {
    if (invalidCustomRange) return;
    setLoading(true);
    setError("");
    const params = {
      start_date: dateState.startDate || undefined,
      end_date: dateState.endDate || undefined,
    };

    try {
      const [ov, tr, la, vo, no] = await Promise.all([
        fetchAnalyticsOverview(params),
        fetchTrendsAnalytics(params),
        fetchLanguageAnalytics(params),
        fetchVoiceAnalytics(params),
        fetchNotificationAnalytics(params),
      ]);
      setOverview(ov);
      setTrends(tr);
      setLanguages(la);
      setVoice(vo);
      setNotifications(no);
    } catch (err) {
      setError(err?.message || "Failed to load platform analytics.");
    } finally {
      setLoading(false);
    }
  }, [dateState.startDate, dateState.endDate, invalidCustomRange]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const changeSubtitle =
    overview?.has_historical_comparison && overview?.grievance_change_percent !== null
      ? `${overview.grievance_change_percent > 0 ? "+" : ""}${overview.grievance_change_percent}% vs previous window (${overview.previous_period_grievances})`
      : "No prior comparison baseline";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex-1">
          <DateRangeFilter
            preset={dateState.preset}
            startDate={dateState.startDate}
            endDate={dateState.endDate}
            onChange={setDateState}
            validationError={
              invalidCustomRange ? "Start date must precede end date." : ""
            }
          />
        </div>
        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-white border border-slate-200 text-xs font-semibold text-[#123B65] hover:bg-slate-50 shadow-sm disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {error ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-4 flex items-center gap-3 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Top KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KPICard
          title="Total Grievances"
          value={overview?.total_grievances}
          subtitle={changeSubtitle}
          icon={ShieldAlert}
          accent="navy"
        />
        <KPICard
          title="Resolved Grievances"
          value={overview?.resolved_grievances}
          subtitle={
            overview?.resolution_rate !== null && overview?.resolution_rate !== undefined
              ? `Resolution Rate: ${overview.resolution_rate}% (excludes Rejected/Closed)`
              : "Resolution Rate: N/A"
          }
          icon={CheckCircle2}
          accent="teal"
        />
        <KPICard
          title="Pending Grievances"
          value={overview?.pending_grievances}
          subtitle={`Rejected: ${overview?.rejected_grievances ?? 0} | Closed: ${overview?.closed_grievances ?? 0}`}
          icon={Clock}
          accent="amber"
        />
        <KPICard
          title="AI & Legal Queries"
          value={overview?.total_chat_interactions}
          subtitle={`Knowledge Base Docs: ${overview?.total_documents ?? 0}`}
          icon={MessageSquare}
          accent="indigo"
        />
      </div>

      {/* Combined Platform Activity Trend */}
      <TrendChart data={trends?.timeline || []} />

      {/* Voice & Notification Snapshot */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Most Used Language"
          value={languages?.most_used_language || "N/A"}
          subtitle={`Across ${languages?.total_interactions ?? 0} recorded events`}
          icon={Languages}
          accent="navy"
        />
        <KPICard
          title="Voice Interactions"
          value={voice?.total_voice_interactions}
          subtitle={`Recognition OK: ${voice?.recognition_success_count ?? 0} | Errors: ${voice?.recognition_failure_count ?? 0}`}
          icon={Mic}
          accent="teal"
        />
        <KPICard
          title="Notification Read Rate"
          value={
            notifications?.read_rate !== null && notifications?.read_rate !== undefined
              ? `${notifications.read_rate}%`
              : "N/A"
          }
          subtitle={`Read: ${notifications?.read_notifications ?? 0} / ${notifications?.total_notifications ?? 0} total`}
          icon={Bell}
          accent="amber"
        />
        <KPICard
          title="Published Announcements"
          value={notifications?.published_announcements}
          subtitle={`Total announcement drafts & broadcasts: ${notifications?.total_announcements ?? 0}`}
          icon={Megaphone}
          accent="indigo"
        />
      </div>

      {/* Multilingual Overview */}
      <LanguageChart
        interactionsByLanguage={languages?.interactions_by_language || []}
        voiceByLanguage={voice?.voice_by_language || []}
      />

      {/* Quick Deep-Dive Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/admin/analytics/grievances"
          className="bg-white rounded-2xl border border-slate-200/80 p-5 hover:border-[#0F9D91] transition-colors flex items-center justify-between"
        >
          <div>
            <p className="text-sm font-bold text-[#123B65]">Grievance Drill-Down</p>
            <p className="text-xs text-slate-500 mt-1">
              Categories, state/district heat counts & resolution speed
            </p>
          </div>
          <TrendingUp className="w-5 h-5 text-[#0F9D91]" />
        </Link>

        <Link
          to="/admin/analytics/schemes"
          className="bg-white rounded-2xl border border-slate-200/80 p-5 hover:border-[#0F9D91] transition-colors flex items-center justify-between"
        >
          <div>
            <p className="text-sm font-bold text-[#123B65]">Scheme Engagement</p>
            <p className="text-xs text-slate-500 mt-1">
              Most viewed schemes & preliminary eligibility activity
            </p>
          </div>
          <FileText className="w-5 h-5 text-[#0F9D91]" />
        </Link>

        <Link
          to="/admin/reports"
          className="bg-white rounded-2xl border border-slate-200/80 p-5 hover:border-[#0F9D91] transition-colors flex items-center justify-between"
        >
          <div>
            <p className="text-sm font-bold text-[#123B65]">Download CSV & PDF Reports</p>
            <p className="text-xs text-slate-500 mt-1">
              Generate anonymized administrative compliance reports
            </p>
          </div>
          <FileText className="w-5 h-5 text-[#123B65]" />
        </Link>
      </div>
    </div>
  );
}

export default function Analytics() {
  return (
    <AdminAnalyticsShell
      title="Analytics & Reporting Overview"
      subtitle="Real-time operational metrics computed from verified SQLite governance, AI, scheme, and notification records."
    >
      <OverviewContent />
    </AdminAnalyticsShell>
  );
}
