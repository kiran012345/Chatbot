import { Filter, RotateCcw, Search } from "lucide-react";
import {
  COOPERATIVE_CATEGORIES,
  VERIFICATION_STATUSES,
  getDirectoryUiLabels,
  getLocalizedCategoryName,
} from "../config/cooperativeI18n";
import { useAppContext } from "../context/AppContext";

export default function CooperativeFilters({
  filters,
  locations,
  onChange,
  onReset,
}) {
  const { language } = useAppContext();
  const labels = getDirectoryUiLabels(language);

  const states = locations?.states || [];
  const districts =
    (filters.state && locations?.districts_by_state?.[filters.state]) ||
    Object.values(locations?.districts_by_state || {}).flat();
  const uniqueDistricts = [...new Set(districts)].sort();
  const services = locations?.available_services || [];

  const update = (key, val) => {
    if (key === "state") {
      onChange({ ...filters, state: val, district: "" });
    } else {
      onChange({ ...filters, [key]: val });
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#123B65]">
          <Filter className="w-4 h-4 text-[#0F9D91]" />
          <span>Search &amp; Directory Filters</span>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#123B65]"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{labels.clearFilters}</span>
        </button>
      </div>

      {/* Keyword Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={filters.q}
          onChange={(e) => update("q", e.target.value)}
          placeholder={labels.searchPlaceholder}
          className="w-full rounded-xl border border-slate-200 bg-[#F5F7FA] pl-10 pr-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#0F9D91] focus:bg-white focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
            State
          </label>
          <select
            value={filters.state}
            onChange={(e) => update("state", e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm focus:border-[#0F9D91] focus:outline-none"
          >
            <option value="">All States</option>
            {states.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
            District
          </label>
          <select
            value={filters.district}
            onChange={(e) => update("district", e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm focus:border-[#0F9D91] focus:outline-none"
          >
            <option value="">All Districts</option>
            {uniqueDistricts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
            Society Category
          </label>
          <select
            value={filters.category}
            onChange={(e) => update("category", e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm focus:border-[#0F9D91] focus:outline-none"
          >
            <option value="">All Categories</option>
            {COOPERATIVE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {getLocalizedCategoryName(c, language)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
            Verification
          </label>
          <select
            value={filters.verification_status}
            onChange={(e) => update("verification_status", e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm focus:border-[#0F9D91] focus:outline-none"
          >
            <option value="">All Statuses</option>
            {VERIFICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
            Service Offered
          </label>
          <select
            value={filters.service}
            onChange={(e) => update("service", e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm focus:border-[#0F9D91] focus:outline-none"
          >
            <option value="">All Services</option>
            {services.map((srv) => (
              <option key={srv} value={srv}>
                {srv}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
            Sort By
          </label>
          <select
            value={filters.sort_by}
            onChange={(e) => update("sort_by", e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm focus:border-[#0F9D91] focus:outline-none"
          >
            <option value="society_name">Society Name (A–Z)</option>
            <option value="recently_added">Recently Added</option>
            <option value="society_category">Society Category</option>
          </select>
        </div>
      </div>
    </div>
  );
}
