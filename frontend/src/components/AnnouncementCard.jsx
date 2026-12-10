import { Calendar, ExternalLink, Megaphone, Users } from "lucide-react";

export default function AnnouncementCard({
  category,
  title,
  summary,
  description,
  date,
  publishedAt,
  priority = "Normal",
  targetAudience,
  officialSourceUrl,
}) {
  const displayBody = description || summary || "";
  const displayDate = publishedAt
    ? new Date(publishedAt).toLocaleDateString([], { dateStyle: "medium" })
    : date || "";

  return (
    <article className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition hover:border-[#0F9D91]/40">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#123B65]/8 px-2.5 py-1 text-[11px] font-semibold text-[#123B65]">
            <Megaphone className="h-3 w-3 text-[#0F9D91]" />
            {category}
          </span>
          {priority && priority !== "Normal" && (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                priority === "Urgent"
                  ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
                  : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
              }`}
            >
              {priority}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {targetAudience && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
              <Users className="h-3 w-3" />
              {targetAudience}
            </span>
          )}
          {displayDate && (
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
              <Calendar className="h-3 w-3" />
              {displayDate}
            </span>
          )}
        </div>
      </div>

      <h3 className="mt-3 text-sm font-semibold text-[#123B65]">{title}</h3>
      <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-600">
        {displayBody}
      </p>

      {officialSourceUrl && (
        <a
          href={officialSourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-[#0F9D91] hover:underline"
        >
          <span>Official Reference</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      )}
    </article>
  );
}
