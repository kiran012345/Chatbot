import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Loader2, Search } from "lucide-react";
import CooperativeCard from "../components/CooperativeCard";
import CooperativeFilters from "../components/CooperativeFilters";
import { getDirectoryUiLabels } from "../config/cooperativeI18n";
import { useAppContext } from "../context/AppContext";
import {
  fetchCooperativeCategories,
  fetchCooperativeLocations,
  searchCooperatives,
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

export default function CooperativeSearch() {
  const { language } = useAppContext();
  const labels = getDirectoryUiLabels(language);

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState({
    states: [],
    districts_by_state: {},
    available_services: [],
  });
  const [societies, setSocieties] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchCooperativeCategories(), fetchCooperativeLocations()])
      .then(([cats, locs]) => {
        setCategories(cats || []);
        setLocations(locs || {});
      })
      .catch(() => {});
  }, []);

  const runSearch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await searchCooperatives({
        ...filters,
        page,
        page_size: 12,
      });
      setSocieties(res.societies || []);
      setTotal(res.total || 0);
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    runSearch();
  }, [runSearch]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/cooperatives"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F9D91] hover:underline mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Cooperative Directory
          </Link>
          <h1 className="text-xl font-bold text-[#123B65] flex items-center gap-2">
            <Search className="w-5 h-5 text-[#0F9D91]" />
            Advanced Society Search
          </h1>
        </div>
      </div>

      {/* Category Quick Chips */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => {
          const active = filters.category === cat.name;
          return (
            <button
              key={cat.name}
              type="button"
              onClick={() => {
                setPage(1);
                setFilters((f) => ({
                  ...f,
                  category: active ? "" : cat.name,
                }));
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold border transition ${
                active
                  ? "bg-[#123B65] text-white border-[#123B65]"
                  : "bg-white text-slate-600 border-slate-200 hover:border-[#0F9D91]"
              }`}
            >
              {cat.name} ({cat.count})
            </button>
          );
        })}
      </div>

      <CooperativeFilters
        filters={filters}
        locations={locations}
        onChange={(next) => {
          setPage(1);
          setFilters(next);
        }}
        onReset={() => {
          setPage(1);
          setFilters(INITIAL_FILTERS);
        }}
      />

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin text-[#0F9D91]" />
          <span>Running backend directory query...</span>
        </div>
      ) : societies.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">
          {labels.noResults}
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-xs font-semibold text-slate-500">
            Found {total} matching cooperative record(s)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {societies.map((s) => (
              <CooperativeCard key={s.id} society={s} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
