import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldAlert,
  Timer,
} from "lucide-react";
import AdminAnalyticsShell from "../components/analytics/AdminAnalyticsShell";
import DateRangeFilter, {
  computePresetDates,
} from "../components/analytics/DateRangeFilter";
import GrievanceCharts from "../components/analytics/GrievanceCharts";
import KPICard from "../components/analytics/KPICard";
import TrendChart from "../components/analytics/TrendChart";
import { fetchGrievanceAnalytics } from "../services/analyticsService";

function GrievanceAnalyticsContent() {
  const initialDates = computePresetDates("30d");
  const [dateState, setDateState] = useState({
    preset: "30d",
    startDate: initialDates.startDate,
    endDate: initialDates.endDate,
  });
  const [stateFilter, setStateFilter] = useState("");
  const [districtFilter, setDistrictFilter] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const invalidCustom =
    Boolean(dateState.startDate) &&
    Boolean(dateState.endDate) &&
    dateState.startDate > dateState.endDate;

  const loadData = useCallback(async () => {
    if (invalidCustom) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetchGrievanceAnalytics({
        start_date: dateState.startDate || undefined,
        end_date: dateState.endDate || undefined,
        state: stateFilter || undefined,
        district: districtFilter || undefined,
      });
      setData(res);
    } catch (err) {
      setError(err?.message || "Failed to load grievance analytics.");
    } finally {
      setLoading(false);
    }
  }, [
    dateState.startDate,
    dateState.endDate,
    stateFilter,
    districtFilter,
    invalidCustom,
  ]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row gap-4">
        <div className="flex-1">
          <DateRangeFilter
            preset={dateState.preset}
            startDate={dateState.startDate}
            endDate={dateState.endDate}
            onChange={setDateState}
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
              Filter State
            </label>
            <input
              type="text"
              placeholder="e.g. Telangana"
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F9D91]/40"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
              Filter District
            </label>
            <input
              type="text"
              placeholder="e.g. Warangal"
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F9D91]/40"
            />
          </div>
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#123B65] text-white text-xs font-semibold hover:bg-[#0e2e4f] disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Apply
          </button>
        </div>
      </div>

      {error ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-4 flex items-center gap-3 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KPICard
          title="Total Grievances"
          value={data?.total_grievances}
          subtitle={`Rejected: ${data?.rejected_grievances ?? 0} | Closed: ${data?.closed_grievances ?? 0}`}
          icon={ShieldAlert}
          accent="navy"
        />
        <KPICard
          title="Resolution Rate"
          value={
            data?.resolution_rate !== null && data?.resolution_rate !== undefined
              ? `${data.resolution_rate}%`
              : "N/A"
          }
          subtitle={`${data?.resolved_grievances ?? 0} resolved out of ${data?.total_grievances ?? 0} total`}
          icon={CheckCircle2}
          accent="teal"
        />
        <KPICard
          title="Active / Pending"
          value={data?.pending_grievances}
          subtitle="Submitted, Under Review, Assigned, or In Progress"
          icon={Clock}
          accent="amber"
        />
        <KPICard
          title="Avg Resolution Time"
          value={
            data?.average_resolution_hours !== null &&
            data?.average_resolution_hours !== undefined
              ? `${data.average_resolution_hours} hrs`
              : "N/A"
          }
          subtitle="Calculated strictly from Resolved grievance history timestamps"
          icon={Timer}
          accent="indigo"
        />
      </div>

      <GrievanceCharts
        statusDistribution={data?.status_distribution || []}
        categoryDistribution={data?.category_distribution || []}
        stateDistribution={data?.state_distribution || []}
      />

      <TrendChart
        data={data?.registration_trend || []}
        title="Grievance Registration Trend"
        subtitle="Daily/monthly volume of grievance registrations based on selected range"
        series={[{ key: "count", name: "Grievances Registered", color: "#123B65" }]}
      />

      {/* District Summary Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
        <h3 className="text-base font-bold text-[#123B65] mb-1">
          Top Districts by Grievance Volume
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Privacy-safe district breakdown (citizen names and descriptions are never exposed)
        </p>
        {!data?.district_distribution || data.district_distribution.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            No regional grievance records available for this filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 px-3">District / State</th>
                  <th className="py-2.5 px-3 text-right">Grievance Count</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.district_distribution.map((row) => (
                  <tr key={row.region} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-medium text-slate-700">
                      {row.region}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-[#123B65]">
                      {row.count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default function GrievanceAnalytics() {
  return (
    <AdminAnalyticsShell
      title="Grievance Analytics"
      subtitle="Status distributions, resolution performance, category volume, and state/district hotspots."
    >
      <GrievanceAnalyticsContent />
    </AdminAnalyticsShell>
  );
}
