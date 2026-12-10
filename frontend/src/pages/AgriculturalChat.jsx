import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, BotMessageSquare, History } from "lucide-react";
import AgricultureChatPanel from "../components/AgricultureChatPanel";
import { useAuth } from "../context/AuthContext";
import { fetchAgricultureHistory } from "../services/agricultureService";

export default function AgriculturalChat() {
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const initialPrompt = location.state?.initialPrompt || "";

  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (!isAuthenticated) {
      setHistory([]);
      return;
    }
    fetchAgricultureHistory({ page: 1, pageSize: 10 })
      .then((res) => setHistory(res.items || []))
      .catch(() => {});
  }, [isAuthenticated]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/agriculture"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F9D91] hover:underline mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Agricultural Assistance
          </Link>
          <h1 className="text-xl sm:text-2xl font-bold text-[#123B65] flex items-center gap-2">
            <BotMessageSquare className="w-6 h-6 text-[#0F9D91]" />
            Multilingual AI Agricultural Assistant
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <AgricultureChatPanel initialPrompt={initialPrompt} />
        </div>

        <aside className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-3 h-fit">
          <h2 className="text-sm font-bold text-[#123B65] flex items-center gap-2">
            <History className="w-4 h-4 text-[#0F9D91]" />
            Saved Personal History
          </h2>
          {!isAuthenticated ? (
            <p className="text-xs text-slate-500">
              Sign in to retain your personal crop &amp; advisory inquiry history across sessions.
            </p>
          ) : history.length === 0 ? (
            <p className="text-xs text-slate-500">
              Your previous agricultural AI questions will appear here once asked.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
              {history.map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl bg-[#F5F7FA] border border-slate-200/70 p-3 text-xs space-y-1"
                >
                  <p className="font-bold text-[#123B65]">{h.query}</p>
                  <p className="text-slate-600 line-clamp-3">
                    {h.response_summary}
                  </p>
                  <p className="text-[10px] text-slate-400 uppercase">
                    {h.language} • {new Date(h.created_at).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
