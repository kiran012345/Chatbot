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

const LANG_COLORS = [
  "#123B65",
  "#0F9D91",
  "#2563EB",
  "#F59E0B",
  "#8B5CF6",
  "#EC4899",
];

export default function LanguageChart({
  interactionsByLanguage = [],
  voiceByLanguage = [],
  title = "Multilingual Usage Distribution",
  subtitle = "Real chatbot, legal, grievance, and voice interactions across supported languages",
}) {
  const nonZero = interactionsByLanguage.filter((x) => x.count > 0);
  const hasVoice = voiceByLanguage.some((x) => x.count > 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
        <h3 className="text-base font-bold text-[#123B65] mb-1">{title}</h3>
        <p className="text-xs text-slate-500 mb-4">{subtitle}</p>
        {nonZero.length === 0 ? (
          <div className="h-64 flex items-center justify-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-sm text-slate-500 text-center px-4">
            No language interaction events recorded yet.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={nonZero}
                  dataKey="count"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  outerRadius={92}
                  paddingAngle={2}
                >
                  {nonZero.map((entry, idx) => (
                    <Cell
                      key={entry.label}
                      fill={LANG_COLORS[idx % LANG_COLORS.length]}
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
          Language Volume Comparison
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          {hasVoice
            ? "Comparing overall interactions and voice interactions per language"
            : "Total recorded usage across all six supported languages"}
        </p>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={interactionsByLanguage.map((item) => {
                const v = voiceByLanguage.find((x) => x.label === item.label);
                return {
                  language: item.label,
                  total: item.count,
                  voice: v ? v.count : 0,
                };
              })}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="language" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar dataKey="total" name="All Interactions" fill="#123B65" radius={[4, 4, 0, 0]} />
              {hasVoice ? (
                <Bar dataKey="voice" name="Voice Interactions" fill="#0F9D91" radius={[4, 4, 0, 0]} />
              ) : null}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
