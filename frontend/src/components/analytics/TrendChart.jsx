import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export default function TrendChart({
  data = [],
  title = "Platform Activity Trend",
  subtitle = "Daily aggregated activity across grievances, AI queries, voice, and schemes",
  series = [
    { key: "grievances", name: "Grievances", color: "#123B65" },
    { key: "chat", name: "AI & Legal Queries", color: "#0F9D91" },
    { key: "voice", name: "Voice Assistant", color: "#F59E0B" },
    { key: "schemes", name: "Scheme Activity", color: "#6366F1" },
  ],
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
      <h3 className="text-base font-bold text-[#123B65] mb-1">{title}</h3>
      <p className="text-xs text-slate-500 mb-4">{subtitle}</p>
      {data.length === 0 ? (
        <div className="h-64 flex items-center justify-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-sm text-slate-500 text-center px-4">
          No activity timeline data recorded in the selected date range.
        </div>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 20, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="period" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              {series.map((s) => (
                <Line
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.name}
                  stroke={s.color}
                  strokeWidth={2.25}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
