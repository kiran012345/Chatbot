import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
  Loader2,
  PlusCircle,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import GrievanceCard from "../components/GrievanceCard";
import GrievanceFilters from "../components/GrievanceFilters";
import StatCard from "../components/StatCard";
import {
  getGrievanceLabels,
  GRIEVANCE_CATEGORIES,
} from "../config/grievanceI18n";
import { useAppContext } from "../context/AppContext";
import { listMyGrievances } from "../services/grievanceService";

export default function MyGrievances() {
  const navigate = useNavigate();
  const { language } = useAppContext();
  const labels = getGrievanceLabels(language === "auto" ? "en" : language);

  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    submitted: 0,
    under_review: 0,
    assigned: 0,
    in_progress: 0,
    resolved: 0,
    rejected: 0,
    closed: 0,
  });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [quickTrackId, setQuickTrackId] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadGrievances = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await listMyGrievances({
        status: statusFilter,
        category: categoryFilter,
        search,
        page,
        pageSize,
      });
      setItems(data.items || []);
      setTotal(data.total || 0);
      if (data.stats) setStats(data.stats);
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Unable to load your grievances."
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, categoryFilter, search, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadGrievances();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadGrievances]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const inProgressCombined =
    (stats.under_review || 0) + (stats.assigned || 0) + (stats.in_progress || 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#123B65]/10 text-[#123B65]">
              <ClipboardList className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#123B65]">
                {labels.pageTitle}
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-slate-600">
                Register cooperative society or scheme grievances, attach
                supporting documents, and track live status updates from your
                session dashboard.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/grievances/track"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-xs font-semibold text-[#123B65] hover:border-[#0F9D91]"
            >
              <Search className="h-4 w-4 text-[#0F9D91]" />
              <span>{labels.trackBtn}</span>
            </Link>

            <Link
              to="/grievances/register"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F9D91] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0b7d73]"
            >
              <PlusCircle className="h-4 w-4" />
              <span>{labels.registerBtn}</span>
            </Link>
          </div>
        </div>

        {/* Quick Track by ID */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (quickTrackId.trim()) {
              navigate(
                `/grievances/track/${encodeURIComponent(quickTrackId.trim())}`
              );
            }
          }}
          className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4"
        >
          <input
            type="text"
            value={quickTrackId}
            onChange={(e) => setQuickTrackId(e.target.value)}
            placeholder="Quick track by ID (e.g., GRV-2026-000001)..."
            className="min-w-[230px] flex-1 rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-xs text-slate-800 focus:border-[#0F9D91] focus:bg-white focus:outline-none sm:max-w-xs"
          />
          <button
            type="submit"
            disabled={!quickTrackId.trim()}
            className="rounded-xl bg-[#123B65] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0c2744] disabled:opacity-50"
          >
            Track Status
          </button>
          <Link
            to="/admin/grievances"
            className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#123B65]"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#0F9D91]" />
            <span>Admin Portal</span>
          </Link>
        </form>
      </section>

      {/* Real Database Statistics */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title="Total Grievances"
          value={stats.total}
          icon={ClipboardList}
          subtitle="Your registered cases"
          accent="navy"
        />
        <StatCard
          title="Submitted"
          value={stats.submitted}
          icon={Clock}
          subtitle="Awaiting initial review"
          accent="teal"
        />
        <StatCard
          title="In Progress"
          value={inProgressCombined}
          icon={Loader2}
          subtitle="Review / Assigned / Active"
          accent="navy"
        />
        <StatCard
          title="Resolved"
          value={stats.resolved}
          icon={CheckCircle2}
          subtitle="Completed by authority"
          accent="teal"
        />
        <StatCard
          title="Rejected"
          value={stats.rejected}
          icon={XCircle}
          subtitle="With reason & next steps"
          accent="navy"
        />
      </section>

      {/* Filters */}
      <GrievanceFilters
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        status={statusFilter}
        onStatusChange={(val) => {
          setStatusFilter(val);
          setPage(1);
        }}
        category={categoryFilter}
        onCategoryChange={(val) => {
          setCategoryFilter(val);
          setPage(1);
        }}
        categories={GRIEVANCE_CATEGORIES}
      />

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Grievances List */}
      {loading ? (
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-[#0F9D91]" />
          <span>Loading your grievances...</span>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-[#123B65]">
            No grievances found
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Submit a new complaint to receive a unique tracking ID, or adjust your
            filters.
          </p>
          <Link
            to="/grievances/register"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#0F9D91] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b7d73]"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Register First Grievance</span>
          </Link>
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {items.map((grievance) => (
              <GrievanceCard key={grievance.id} grievance={grievance} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs">
              <span className="text-slate-500">
                Page {page} of {totalPages} ({total} total)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-[#123B65] disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-[#123B65] disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
