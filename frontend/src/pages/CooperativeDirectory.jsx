import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  BookOpen,
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileCheck,
  Info,
  LayoutGrid,
  Loader2,
  Search,
  Users,
} from "lucide-react";
import CooperativeCard from "../components/CooperativeCard";
import CooperativeFilters from "../components/CooperativeFilters";
import CooperativeMap from "../components/CooperativeMap";
import { getDirectoryUiLabels } from "../config/cooperativeI18n";
import { useAppContext } from "../context/AppContext";
import {
  fetchCooperativeLocations,
  listCooperatives,
} from "../services/cooperativeService";

const INITIAL_FILTERS = {
  q: "",
  state: "",
  district: "",
  category: "",
  verification_status: "",
  service: "",
  sort_by: "society_name",
};

export default function CooperativeDirectory() {
  const { language } = useAppContext();
  const labels = getDirectoryUiLabels(language);

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState("list"); // "list" | "map"
  const [locations, setLocations] = useState({
    states: [],
    districts_by_state: {},
    available_services: [],
  });
  const [societies, setSocieties] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const pageSize = 12;

  useEffect(() => {
    fetchCooperativeLocations()
      .then((loc) => setLocations(loc))
      .catch(() => {});
  }, []);

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await listCooperatives({
        ...filters,
        page,
        page_size: pageSize,
      });
      setSocieties(data.societies || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Unable to load cooperative directory."
      );
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  const handleFiltersChange = (next) => {
    setPage(1);
    setFilters(next);
  };

  const handleReset = () => {
    setPage(1);
    setFilters(INITIAL_FILTERS);
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      {/* Banner Header */}
      <section className="bg-gradient-to-r from-[#123B65] to-[#0F4C75] text-white rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
              <Building2 className="w-6 h-6 text-[#0F9D91]" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                {labels.pageTitle}
              </h1>
              <p className="text-xs sm:text-sm text-slate-200 mt-1 max-w-2xl">
                {labels.pageSubtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/cooperatives/search"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs font-semibold transition"
            >
              <Search className="w-3.5 h-3.5" />
              <span>{labels.searchPageLink}</span>
            </Link>
            <Link
              to="/cooperatives/membership-guidance"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F9D91] hover:bg-[#0c857b] px-3.5 py-2 text-xs font-semibold transition"
            >
              <Users className="w-3.5 h-3.5" />
              <span>{labels.membershipLink}</span>
            </Link>
            <Link
              to="/cooperatives/registration-guide"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white text-[#123B65] hover:bg-slate-100 px-3.5 py-2 text-xs font-semibold transition"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#0F9D91]" />
              <span>{labels.registrationLink}</span>
            </Link>
          </div>
        </div>

        <div className="rounded-xl bg-white/10 px-4 py-2.5 flex items-center gap-2.5 text-xs text-slate-100">
          <Info className="w-4 h-4 text-[#0F9D91] shrink-0" />
          <span>{labels.demoBanner}</span>
        </div>
      </section>

      {/* Filters */}
      <CooperativeFilters
        filters={filters}
        locations={locations}
        onChange={handleFiltersChange}
        onReset={handleReset}
      />

      {/* Result Count & View Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs sm:text-sm font-medium text-slate-600">
          Showing <strong>{societies.length}</strong> of{" "}
          <strong>{total}</strong> listed cooperative records
        </p>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              viewMode === "list"
                ? "bg-[#123B65] text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{labels.listView}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("map")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              viewMode === "map"
                ? "bg-[#123B65] text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>{labels.mapView}</span>
          </button>
        </div>
      </div>

      {error ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-4 flex items-center gap-2.5 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 flex items-center justify-center gap-3 text-sm text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin text-[#0F9D91]" />
          <span>Searching cooperative directory...</span>
        </div>
      ) : societies.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center space-y-3">
          <FileCheck className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-[#123B65]">{labels.noResults}</p>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-xl bg-[#123B65] text-white px-4 py-2 text-xs font-semibold hover:bg-[#0e2e4f]"
          >
            {labels.clearFilters}
          </button>
        </div>
      ) : viewMode === "map" ? (
        <CooperativeMap societies={societies} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {societies.map((soc) => (
            <CooperativeCard key={soc.id} society={soc} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 ? (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>
          <span className="text-xs font-semibold text-slate-600">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
