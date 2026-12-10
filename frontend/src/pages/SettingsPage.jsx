import { useOutletContext } from "react-router-dom";
import {
  Activity,
  CheckCircle2,
  Database,
  Globe,
  RefreshCw,
  Settings as SettingsIcon,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { SUPPORTED_LANGUAGES, useAppContext } from "../context/AppContext";

export default function SettingsPage() {
  const { healthState } = useOutletContext();
  const { health, loading, error, refresh } = healthState;
  const {
    language,
    setLanguage,
    sidebarCollapsed,
    toggleSidebarCollapsed,
  } = useAppContext();

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#123B65]/10 text-[#123B65]">
            <SettingsIcon className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#123B65]">
              Portal Settings & Diagnostics
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Manage your language preference, layout options, and inspect live
              backend connectivity from Task 1.
            </p>
          </div>
        </div>
      </section>

      {/* Interface Preferences */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-base font-bold text-[#123B65]">
          Interface Preferences
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Language changes update the active selection across the dashboard; full
          UI translation will arrive in a future task.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-4">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#123B65]">
              <Globe className="h-4 w-4 text-[#0F9D91]" />
              <span>Preferred Language</span>
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#0F9D91] focus:outline-none"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F5F7FA] p-4">
            <div>
              <p className="text-xs font-semibold text-[#123B65]">
                Compact Desktop Sidebar
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Collapse desktop sidebar to icon-only mode.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                sidebarCollapsed
                  ? "bg-[#0F9D91] text-white"
                  : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {sidebarCollapsed ? "Collapsed" : "Expanded"}
            </button>
          </div>
        </div>
      </section>

      {/* Task 1 Backend Connectivity Check */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F9D91]/10 text-[#0F9D91]">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#123B65]">
                Backend Service Status
              </h3>
              <p className="text-xs text-slate-500">
                FastAPI <code>/health</code> endpoint diagnostics
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#123B65] transition hover:bg-[#F5F7FA] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>{loading ? "Checking..." : "Refresh Check"}</span>
          </button>
        </div>

        <div className="mt-4">
          {error ? (
            <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <p className="font-semibold">Backend Server Offline</p>
                <p className="mt-0.5 text-xs text-rose-700">
                  {error} Start the FastAPI server to inspect live backend status.
                </p>
              </div>
            </div>
          ) : health ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>API Status</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold capitalize text-[#123B65]">
                  {health.status} (v{health.version})
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <Database className="h-4 w-4 text-[#0F9D91]" />
                  <span>Database</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-[#123B65]">
                  {health.database?.backend?.toUpperCase() || "SQLite"} —{" "}
                  {health.database?.connected ? "Connected" : "Disconnected"}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <ShieldCheck className="h-4 w-4 text-[#0F9D91]" />
                  <span>AI Integration</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-[#123B65]">
                  {health.ai?.configured
                    ? `Ready (${health.ai.model})`
                    : "Pending future task"}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-4 text-sm text-slate-500">
              Checking backend health endpoint...
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
