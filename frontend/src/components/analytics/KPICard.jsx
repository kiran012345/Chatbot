import React from "react";

/**
 * Reusable KPI summary card displaying verified server-side metrics.
 * Shows "N/A" whenever an optional/rate metric cannot be computed from real data.
 */
export default function KPICard({
  title,
  value,
  subtitle = "",
  icon: Icon,
  accent = "navy",
}) {
  const displayValue =
    value === null || value === undefined || value === ""
      ? "N/A"
      : typeof value === "number"
        ? value.toLocaleString()
        : value;

  const badgeClass =
    accent === "teal"
      ? "bg-teal-50 text-[#0F9D91] border-teal-200/70"
      : accent === "amber"
        ? "bg-amber-50 text-amber-700 border-amber-200/70"
        : accent === "indigo"
          ? "bg-indigo-50 text-indigo-700 border-indigo-200/70"
          : "bg-[#123B65]/10 text-[#123B65] border-[#123B65]/15";

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 flex items-start justify-between gap-4 hover:shadow-md transition-shadow">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 truncate">
          {title}
        </p>
        <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#123B65] tracking-tight">
          {displayValue}
        </p>
        {subtitle ? (
          <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
            {subtitle}
          </p>
        ) : null}
      </div>
      {Icon ? (
        <div
          className={`shrink-0 w-11 h-11 rounded-xl border flex items-center justify-center ${badgeClass}`}
        >
          <Icon className="w-5 h-5" />
        </div>
      ) : null}
    </div>
  );
}
