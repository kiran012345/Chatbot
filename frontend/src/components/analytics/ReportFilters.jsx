import { Filter, RotateCcw } from "lucide-react";

const GRIEVANCE_STATUS_OPTIONS = [
  "Submitted",
  "Under Review",
  "Assigned",
  "In Progress",
  "Resolved",
  "Rejected",
  "Closed",
];

const GRIEVANCE_CATEGORY_OPTIONS = [
  "Cooperative Society Management",
  "Membership Issues",
  "Financial Irregularities",
  "Loan and Credit Issues",
  "Election and Governance Issues",
  "Government Scheme Issues",
  "Crop Insurance Issues",
  "Corruption or Mismanagement",
  "Other",
];

export default function ReportFilters({
  filters,
  onChange,
  onReset,
  showGrievanceFilters = true,
}) {
  const update = (key, val) => onChange({ ...filters, [key]: val });

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#123B65]">
          <Filter className="w-4 h-4 text-[#0F9D91]" />
          <span>Report Parameters & Privacy-Safe Filters</span>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#123B65]"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Filters
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
            Start Date
          </label>
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => update("startDate", e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F9D91]/40"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
            End Date
          </label>
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => update("endDate", e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F9D91]/40"
          />
        </div>

        {showGrievanceFilters ? (
          <>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                Category
              </label>
              <select
                value={filters.category}
                onChange={(e) => update("category", e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#0F9D91]/40"
              >
                <option value="">All Categories</option>
                {GRIEVANCE_CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                Status
              </label>
              <select
                value={filters.status}
                onChange={(e) => update("status", e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#0F9D91]/40"
              >
                <option value="">All Statuses</option>
                {GRIEVANCE_STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                State
              </label>
              <input
                type="text"
                placeholder="e.g. Telangana"
                value={filters.state}
                onChange={(e) => update("state", e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F9D91]/40"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                District
              </label>
              <input
                type="text"
                placeholder="e.g. Warangal"
                value={filters.district}
                onChange={(e) => update("district", e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F9D91]/40"
              />
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
