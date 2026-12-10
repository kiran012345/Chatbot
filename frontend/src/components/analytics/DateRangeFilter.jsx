import { Calendar } from "lucide-react";

const PRESETS = [
  { key: "7d", label: "Last 7 Days", days: 7 },
  { key: "30d", label: "Last 30 Days", days: 30 },
  { key: "90d", label: "Last 90 Days", days: 90 },
  { key: "year", label: "This Year", days: null },
  { key: "all", label: "All Time", days: null },
  { key: "custom", label: "Custom Range", days: null },
];

function toISODate(d) {
  return d.toISOString().slice(0, 10);
}

export function computePresetDates(presetKey) {
  const today = new Date();
  const end = toISODate(today);

  if (presetKey === "all") {
    return { startDate: "", endDate: "" };
  }
  if (presetKey === "year") {
    return { startDate: `${today.getFullYear()}-01-01`, endDate: end };
  }
  const found = PRESETS.find((p) => p.key === presetKey);
  if (found && found.days) {
    const start = new Date(today);
    start.setDate(start.getDate() - found.days);
    return { startDate: toISODate(start), endDate: end };
  }
  return { startDate: "", endDate: "" };
}

export default function DateRangeFilter({
  preset,
  startDate,
  endDate,
  onChange,
  validationError = "",
}) {
  const handlePresetClick = (key) => {
    if (key === "custom") {
      onChange({ preset: "custom", startDate, endDate });
      return;
    }
    const dates = computePresetDates(key);
    onChange({ preset: key, ...dates });
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#123B65]">
          <Calendar className="w-4 h-4 text-[#0F9D91]" />
          <span>Reporting Timeframe</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => {
            const active = preset === p.key;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => handlePresetClick(p.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#123B65] text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {preset === "custom" ? (
        <div className="flex flex-wrap items-end gap-3 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) =>
                onChange({ preset: "custom", startDate: e.target.value, endDate })
              }
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F9D91]/40"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) =>
                onChange({ preset: "custom", startDate, endDate: e.target.value })
              }
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F9D91]/40"
            />
          </div>
          {startDate && endDate && startDate > endDate ? (
            <p className="text-xs font-medium text-rose-600">
              Start date cannot be after end date.
            </p>
          ) : null}
        </div>
      ) : null}

      {validationError ? (
        <p className="text-xs font-medium text-rose-600">{validationError}</p>
      ) : null}
    </div>
  );
}
