import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpenCheck,
  Bot,
  Gauge,
  Languages,
  Mic,
  RefreshCw,
} from "lucide-react";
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
import AdminAnalyticsShell from "../components/analytics/AdminAnalyticsShell";
import DateRangeFilter, {
  computePresetDates,
} from "../components/analytics/DateRangeFilter";
import KPICard from "../components/analytics/KPICard";
import LanguageChart from "../components/analytics/LanguageChart";
import TrendChart from "../components/analytics/TrendChart";
import {
  fetchChatbotAnalytics,
  fetchLanguageAnalytics,
  fetchVoiceAnalytics,
} from "../services/analyticsService";

const RAG_COLORS = ["#0F9D91", "#123B65", "#EF4444"];

function ChatbotAnalyticsContent() {
  const initialDates = computePresetDates("30d");
  const [dateState, setDateState] = useState({
    preset: "30d",
    startDate: initialDates.startDate,
    endDate: initialDates.endDate,
  });

  const [chatbot, setChatbot] = useState(null);
  const [languages, setLanguages] = useState(null);
  const [voice, setVoice] = useState(null);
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
    const params = {
      start_date: dateState.startDate || undefined,
      end_date: dateState.endDate || undefined,
    };

    try {
      const [ch, la, vo] = await Promise.all([
        fetchChatbotAnalytics(params),
        fetchLanguageAnalytics(params),
        fetchVoiceAnalytics(params),
      ]);
      setChatbot(ch);
      setLanguages(la);
      setVoice(vo);
    } catch (err) {
      setError(err?.message || "Failed to load chatbot and voice analytics.");
    } finally {
      setLoading(false);
    }
  }, [dateState.startDate, dateState.endDate, invalidCustom]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const ragSlices = (chatbot?.rag_vs_non_rag || []).filter((x) => x.count > 0);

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

      {error ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-4 flex items-center gap-3 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KPICard
          title="Total Questions Asked"
          value={chatbot?.total_questions}
          subtitle={`Tracked Sessions: ${chatbot?.total_conversations ?? "N/A"}`}
          icon={Bot}
          accent="navy"
        />
        <KPICard
          title="RAG Grounded Replies"
          value={chatbot?.rag_answered_count}
          subtitle={`Non-RAG: ${chatbot?.non_rag_count ?? 0} | Errors: ${chatbot?.error_count ?? 0}`}
          icon={BookOpenCheck}
          accent="teal"
        />
        <KPICard
          title="Avg Response Latency"
          value={
            chatbot?.average_response_time_ms !== null &&
            chatbot?.average_response_time_ms !== undefined
              ? `${chatbot.average_response_time_ms} ms`
              : "N/A"
          }
          subtitle="Measured server-side without storing raw user text"
          icon={Gauge}
          accent="indigo"
        />
        <KPICard
          title="Voice Events & Top Lang"
          value={voice?.total_voice_interactions}
          subtitle={`Top Language: ${languages?.most_used_language || "N/A"}`}
          icon={Mic}
          accent="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
          <h3 className="text-base font-bold text-[#123B65] mb-1">
            RAG Grounding vs General / Errors
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Share of queries grounded in FAISS Knowledge Base documents
          </p>
          {ragSlices.length === 0 ? (
            <div className="h-64 flex items-center justify-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-sm text-slate-500">
              No AI queries recorded in this timeframe yet.
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={ragSlices}
                    dataKey="count"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={90}
                    paddingAngle={3}
                  >
                    {ragSlices.map((entry, idx) => (
                      <Cell
                        key={entry.label}
                        fill={RAG_COLORS[idx % RAG_COLORS.length]}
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
            Frequently Discussed Topic Categories
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Coarse topic classification only (private prompt text is never stored or exposed)
          </p>
          {!chatbot?.frequently_discussed_topics ||
          chatbot.frequently_discussed_topics.length === 0 ? (
            <div className="h-64 flex items-center justify-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-sm text-slate-500">
              No topic metadata available yet.
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chatbot.frequently_discussed_topics}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={175}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip />
                  <Bar dataKey="count" name="Queries" fill="#123B65" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <TrendChart
        data={chatbot?.interactions_over_time || []}
        title="Chatbot & Legal Query Volume Over Time"
        subtitle="Daily AI assistant and legal RAG question volume"
        series={[{ key: "count", name: "Questions Asked", color: "#0F9D91" }]}
      />

      <LanguageChart
        interactionsByLanguage={languages?.interactions_by_language || []}
        voiceByLanguage={voice?.voice_by_language || []}
        title="Multilingual Usage & Voice Comparison"
        subtitle="Breakdown across English, Telugu, Hindi, Tamil, Kannada, and Malayalam"
      />

      {/* Voice Recognition Health Summary */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-[#0F9D91] flex items-center justify-center">
            <Languages className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[#123B65]">
              Voice Speech Recognition Telemetry
            </h4>
            <p className="text-xs text-slate-500">
              Tracks Web Speech recognition completion vs browser microphone/recognition errors without recording audio.
            </p>
          </div>
        </div>
        <div className="flex gap-6 text-sm">
          <div>
            <span className="text-slate-500 block text-xs">Successes</span>
            <span className="font-bold text-emerald-700">
              {voice?.recognition_success_count ?? 0}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block text-xs">Failures</span>
            <span className="font-bold text-rose-600">
              {voice?.recognition_failure_count ?? 0}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ChatbotAnalytics() {
  return (
    <AdminAnalyticsShell
      title="Chatbot, RAG & Multilingual Voice Analytics"
      subtitle="Aggregated AI utilization, knowledge-base grounding, language adoption, and voice telemetry."
    >
      <ChatbotAnalyticsContent />
    </AdminAnalyticsShell>
  );
}
