import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckSquare,
  Eye,
  Info,
  Landmark,
  RefreshCw,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import AdminAnalyticsShell from "../components/analytics/AdminAnalyticsShell";
import DateRangeFilter, {
  computePresetDates,
} from "../components/analytics/DateRangeFilter";
import KPICard from "../components/analytics/KPICard";
import { fetchSchemeAnalytics } from "../services/analyticsService";

function SchemeAnalyticsContent() {
  const initialDates = computePresetDates("30d");
  const [dateState, setDateState] = useState({
    preset: "30d",
    startDate: initialDates.startDate,
    endDate: initialDates.endDate,
  });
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
      const res = await fetchSchemeAnalytics({
        start_date: dateState.startDate || undefined,
        end_date: dateState.endDate || undefined,
      });
      setData(res);
    } catch (err) {
      setError(err?.message || "Failed to load scheme analytics.");
    } finally {
      setLoading(false);
    }
  }, [dateState.startDate, dateState.endDate, invalidCustom]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const categoryComparison = (data?.schemes_by_category || []).map((cat) => {
    const eng = (data?.engagement_by_category || []).find(
      (e) => e.label === cat.label
    );
    return {
      category: cat.label,
      available: cat.count,
      interactions: eng ? eng.count : 0,
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex-1">
          <DateRangeFilter
            preset={dateState.preset}
            startDate={dateState.startDate}
            endDate={dateState.endDate}
            onChange={setDateState}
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

      {data?.disclaimer ? (
        <div className="bg-teal-50/80 border border-teal-200 text-teal-900 rounded-2xl p-4 flex items-start gap-3 text-xs sm:text-sm">
          <Info className="w-5 h-5 text-[#0F9D91] shrink-0 mt-0.5" />
          <span>{data.disclaimer}</span>
        </div>
      ) : null}

      {error ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-4 flex items-center gap-3 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPICard
          title="Verified Schemes Available"
          value={data?.total_schemes_available}
          subtitle="Active official schemes stored in database"
          icon={Landmark}
          accent="navy"
        />
        <KPICard
          title="Scheme Detail Views"
          value={data?.total_scheme_views}
          subtitle="Total recorded scheme detail inspections"
          icon={Eye}
          accent="teal"
        />
        <KPICard
          title="Eligibility Checks"
          value={data?.total_eligibility_checks}
          subtitle="Preliminary criteria evaluations completed"
          icon={CheckSquare}
          accent="indigo"
        />
      </div>

      {/* Category Chart */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
        <h3 className="text-base font-bold text-[#123B65] mb-1">
          Scheme Catalog vs Engagement by Category
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Number of schemes available compared against views and eligibility checks per category
        </p>
        {categoryComparison.length === 0 ? (
          <div className="h-64 flex items-center justify-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-sm text-slate-500">
            No scheme records available.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryComparison} margin={{ top: 8, right: 20, left: 0, bottom: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="available" name="Schemes Available" fill="#123B65" radius={[4, 4, 0, 0]} />
                <Bar dataKey="interactions" name="Views & Checks" fill="#0F9D91" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Most Viewed Schemes Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
        <h3 className="text-base font-bold text-[#123B65] mb-1">
          Most Viewed & Checked Schemes
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Ranked strictly by real tracked views and eligibility checks in this timeframe
        </p>
        {!data?.most_viewed_schemes || data.most_viewed_schemes.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            No scheme detail views or eligibility checks recorded in the selected date range yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 px-3">Scheme Name</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3 text-right">Detail Views</th>
                  <th className="py-2.5 px-3 text-right">Eligibility Checks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.most_viewed_schemes.map((s) => (
                  <tr key={s.scheme_id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-semibold text-[#123B65]">
                      {s.scheme_name}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{s.category}</td>
                    <td className="py-2.5 px-3 text-right font-semibold">{s.views}</td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[#0F9D91]">
                      {s.eligibility_checks}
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

export default function SchemeAnalytics() {
  return (
    <AdminAnalyticsShell
      title="Government Scheme Analytics"
      subtitle="Real catalog coverage, scheme detail view frequency, and preliminary eligibility check tracking."
    >
      <SchemeAnalyticsContent />
    </AdminAnalyticsShell>
  );
}
