export default function StatCard({
  title,
  value,
  icon: Icon,
  subtitle = "Demo metric",
  accent = "navy",
}) {
  const isTeal = accent === "teal";

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-[#123B65] sm:text-3xl">
            {value}
          </p>
        </div>
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
            isTeal
              ? "bg-[#0F9D91]/10 text-[#0F9D91]"
              : "bg-[#123B65]/10 text-[#123B65]"
          }`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-3 flex items-center gap-1.5">
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            isTeal ? "bg-[#0F9D91]" : "bg-[#123B65]"
          }`}
        />
        <span className="text-[11px] font-medium text-slate-400">
          {subtitle}
        </span>
      </div>
    </div>
  );
}
