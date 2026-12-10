import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ExternalLink,
  Filter,
  Info,
  Landmark,
  Loader2,
  Search,
  Users,
} from "lucide-react";
import {
  fetchSchemeCategories,
  fetchSchemes,
} from "../services/schemeService";

const STATE_OPTIONS = [
  "All",
  "Andhra Pradesh",
  "Telangana",
  "Tamil Nadu",
  "Karnataka",
  "Kerala",
  "Maharashtra",
  "Uttar Pradesh",
  "Gujarat",
];

const LEVEL_OPTIONS = ["All", "Central", "State"];

export default function GovernmentSchemesPage() {
  const [schemes, setSchemes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedState, setSelectedState] = useState("All");
  const [selectedLevel, setSelectedLevel] = useState("All");

  const loadCategories = useCallback(async () => {
    try {
      const data = await fetchSchemeCategories();
      setCategories(data || []);
    } catch {
      // Non-fatal if categories count fails; schemes list handles error
    }
  }, []);

  const loadSchemes = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchSchemes({
        search,
        category: selectedCategory,
        state: selectedState,
        level: selectedLevel,
      });
      setSchemes(data.schemes || []);
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Unable to load government schemes. Ensure the backend server is running."
      );
    } finally {
      setLoading(false);
    }
  }, [search, selectedCategory, selectedState, selectedLevel]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSchemes();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadSchemes]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0F9D91]/10 text-[#0F9D91]">
              <Landmark className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#123B65]">
                Government Schemes Assistance
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-slate-600">
                Discover verified agricultural, crop insurance, infrastructure,
                FPO, and cooperative development schemes with official sources and
                interactive eligibility guidance.
              </p>
            </div>
          </div>

          <Link
            to="/assistant"
            state={{
              initialPrompt:
                "What government schemes are available for farmers and cooperatives?",
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#123B65] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0c2744]"
          >
            <span>Ask AI About Schemes</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Guidance Disclaimer */}
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <span>
            Scheme information is provided for guidance. Final eligibility and
            benefit approval are determined by the relevant government authority.
          </span>
        </div>
      </section>

      {/* Main Content: Filter Sidebar + Scheme Listing */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Filter Sidebar */}
        <aside className="space-y-5 lg:col-span-4 xl:col-span-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#123B65]">
                <Filter className="h-4 w-4 text-[#0F9D91]" />
                <span>Filter Schemes</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setSelectedCategory("All");
                  setSelectedState("All");
                  setSelectedLevel("All");
                }}
                className="text-xs font-medium text-[#0F9D91] hover:underline"
              >
                Reset
              </button>
            </div>

            {/* State Filter */}
            <div className="mt-4">
              <label className="block text-xs font-semibold text-[#123B65]">
                State Applicability
              </label>
              <select
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                aria-label="Filter by state applicability"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs text-slate-800 focus:border-[#0F9D91] focus:outline-none"
              >
                {STATE_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st === "All" ? "All States / All India" : st}
                  </option>
                ))}
              </select>
            </div>

            {/* Central / State Filter */}
            <div className="mt-4">
              <label className="block text-xs font-semibold text-[#123B65]">
                Scheme Level
              </label>
              <div className="mt-1.5 flex gap-1.5">
                {LEVEL_OPTIONS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSelectedLevel(lvl)}
                    className={`flex-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                      selectedLevel === lvl
                        ? "bg-[#123B65] text-white"
                        : "border border-slate-200 bg-[#F5F7FA] text-slate-600 hover:text-[#123B65]"
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Category Filters */}
            <div className="mt-5">
              <p className="mb-2 text-xs font-semibold text-[#123B65]">
                Scheme Categories
              </p>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory("All")}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                    selectedCategory === "All"
                      ? "bg-[#0F9D91] text-white"
                      : "text-slate-600 hover:bg-[#F5F7FA] hover:text-[#123B65]"
                  }`}
                >
                  <span>All Categories</span>
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => setSelectedCategory(cat.name)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                      selectedCategory === cat.name
                        ? "bg-[#0F9D91] text-white"
                        : "text-slate-600 hover:bg-[#F5F7FA] hover:text-[#123B65]"
                    }`}
                  >
                    <span className="pr-2">{cat.name}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        selectedCategory === cat.name
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {cat.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Search + Scheme Cards */}
        <div className="space-y-4 lg:col-span-8 xl:col-span-9">
          {/* Search Bar */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search schemes (e.g., PM-KISAN, PMFBY, PMKSY, AIF, FPO, Soil Health)..."
                aria-label="Search government schemes"
                className="w-full rounded-xl border border-slate-200 bg-[#F5F7FA] py-2.5 pr-4 pl-10 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#0F9D91] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-[#0F9D91]" />
              <span>Loading verified schemes...</span>
            </div>
          ) : schemes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No schemes matched your selected filters. Try clearing your search
              or switching categories.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {schemes.map((scheme) => (
                <article
                  key={scheme.scheme_id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-[#0F9D91]/50 hover:shadow-md"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-[#123B65]/8 px-2.5 py-1 text-[11px] font-semibold text-[#123B65]">
                        {scheme.category}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          {scheme.level}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                          <CheckCircle2 className="h-3 w-3" />
                          {scheme.status}
                        </span>
                      </div>
                    </div>

                    <h3 className="mt-3 text-base font-bold text-[#123B65]">
                      {scheme.name}
                    </h3>

                    <div className="mt-1.5 flex items-start gap-1.5 text-xs text-slate-500">
                      <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F9D91]" />
                      <span>{scheme.department}</span>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-slate-600">
                      {scheme.short_description}
                    </p>

                    {scheme.disambiguation_note && (
                      <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
                        {scheme.disambiguation_note}
                      </div>
                    )}

                    <div className="mt-3 flex items-start gap-1.5 text-xs text-slate-600">
                      <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#123B65]" />
                      <span>
                        <strong>Beneficiaries:</strong>{" "}
                        {(scheme.applicable_beneficiaries || []).join(", ")}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                    <a
                      href={scheme.official_portal_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#123B65]"
                    >
                      <span>Official Portal</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>

                    <Link
                      to={`/schemes/${scheme.scheme_id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F9D91] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0b7d73]"
                    >
                      <span>View Details</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
