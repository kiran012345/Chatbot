import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const STATUS_COLORS = [
  "#123B65",
  "#2563EB",
  "#0F9D91",
  "#F59E0B",
  "#10B981",
  "#EF4444",
  "#64748B",
];

function EmptyChart({ message }) {
  return (
    <div className="h-64 flex items-center justify-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-sm text-slate-500 text-center px-4">
      {message}
    </div>
  );
}

export default function GrievanceCharts({
  statusDistribution = [],
  categoryDistribution = [],
  stateDistribution = [],
}) {
  const nonZeroStatus = statusDistribution.filter((d) => d.count > 0);
  const hasCategories = categoryDistribution.some((d) => d.count > 0);
  const hasStates = stateDistribution.some((d) => d.count > 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
        <h3 className="text-base font-bold text-[#123B65] mb-1">
          Grievances by Status
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Current lifecycle breakdown (Rejected and Closed remain distinct from Resolved)
        </p>
        {nonZeroStatus.length === 0 ? (
          <EmptyChart message="No grievance records found for the selected criteria." />
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={nonZeroStatus}
                  dataKey="count"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={92}
                  paddingAngle={3}
                >
                  {nonZeroStatus.map((entry, idx) => (
                    <Cell
                      key={entry.label}
                      fill={STATUS_COLORS[idx % STATUS_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
        <h3 className="text-base font-bold text-[#123B65] mb-1">
          Grievances by Category
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Distribution across Cooperative Governance complaint categories
        </p>
        {!hasCategories ? (
          <EmptyChart message="No categorized grievances recorded yet." />
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryDistribution}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={150}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip />
                <Bar dataKey="count" name="Grievances" fill="#0F9D91" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
        <h3 className="text-base font-bold text-[#123B65] mb-1">
          Regional Distribution by State
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Aggregated counts by state without exposing citizen names or complaint narratives
        </p>
        {!hasStates ? (
          <EmptyChart message="Insufficient regional data for this filter selection." />
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stateDistribution} margin={{ top: 8, right: 16, left: 0, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="region" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Grievances" fill="#123B65" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
