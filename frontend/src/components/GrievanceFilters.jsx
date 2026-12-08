import { Search } from "lucide-react";

const STATUS_FILTER_OPTIONS = [
  "All",
  "Submitted",
  "Under Review",
  "In Progress",
  "Resolved",
  "Rejected",
];

export default function GrievanceFilters({
  search,
  onSearchChange,
  status,
  onStatusChange,
  category,
  onCategoryChange,
  categories = [],
}) {
  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by Tracking ID (GRV-...) or subject..."
            aria-label="Search grievances"
            className="w-full rounded-xl border border-slate-200 bg-[#F5F7FA] py-2 pr-4 pl-9 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#0F9D91] focus:bg-white focus:outline-none"
          />
        </div>

        {categories.length > 0 && (
          <select
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            aria-label="Filter by category"
            className="rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#0F9D91] focus:outline-none"
          >
            <option value="All">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {STATUS_FILTER_OPTIONS.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onStatusChange(opt)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              status === opt
                ? "bg-[#123B65] text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}
