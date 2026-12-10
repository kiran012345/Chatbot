import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

export default function QuickAccessCard({
  title,
  description,
  icon: Icon,
  to,
  accent = "navy",
}) {
  const isTeal = accent === "teal";

  return (
    <Link
      to={to}
      className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0F9D91]/50 hover:shadow-md"
    >
      <div>
        <div
          className={`inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
            isTeal
              ? "bg-[#0F9D91]/10 text-[#0F9D91] group-hover:bg-[#0F9D91] group-hover:text-white"
              : "bg-[#123B65]/10 text-[#123B65] group-hover:bg-[#123B65] group-hover:text-white"
          }`}
        >
          <Icon className="h-5 w-5" />
        </div>

        <h3 className="mt-4 text-base font-semibold text-[#123B65]">{title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          {description}
        </p>
      </div>

      <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F9D91]">
        <span>Explore Module</span>
        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
      </div>
    </Link>
  );
}
