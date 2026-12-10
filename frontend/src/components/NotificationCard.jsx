import {
  AlertTriangle,
  Bell,
  BookOpen,
  Check,
  ClipboardList,
  Landmark,
  Megaphone,
  Trash2,
} from "lucide-react";

const CATEGORY_ICONS = {
  Grievances: ClipboardList,
  Schemes: Landmark,
  Announcements: Megaphone,
  Legal: BookOpen,
  Platform: Bell,
};

const PRIORITY_STYLES = {
  Normal: "bg-slate-100 text-slate-600",
  Important: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
  Urgent: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
};

function formatDateTime(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function NotificationCard({
  notification,
  onOpen,
  onMarkRead,
  onDelete,
}) {
  const Icon = CATEGORY_ICONS[notification.category] || Bell;
  const priorityClass =
    PRIORITY_STYLES[notification.priority] || PRIORITY_STYLES.Normal;

  return (
    <article
      className={`rounded-2xl border p-4 shadow-xs transition ${
        notification.is_read
          ? "border-slate-200 bg-white"
          : "border-[#0F9D91]/40 bg-white ring-1 ring-[#0F9D91]/15"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => onOpen(notification)}
          className="flex min-w-0 flex-1 items-start gap-3 text-left"
        >
          <div
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              notification.is_read
                ? "bg-slate-100 text-slate-500"
                : "bg-[#0F9D91]/15 text-[#0F9D91]"
            }`}
          >
            {notification.priority === "Urgent" ? (
              <AlertTriangle className="h-4 w-4 text-rose-600" />
            ) : (
              <Icon className="h-4 w-4" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {!notification.is_read && (
                <span className="h-2 w-2 rounded-full bg-[#0F9D91]" />
              )}
              <h3 className="text-sm font-bold text-[#123B65]">
                {notification.title}
              </h3>
              <span className="rounded-full bg-[#123B65]/8 px-2 py-0.5 text-[10px] font-semibold text-[#123B65]">
                {notification.category}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${priorityClass}`}
              >
                {notification.priority}
              </span>
            </div>

            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {notification.message}
            </p>

            <p className="mt-1.5 text-[11px] text-slate-400">
              {formatDateTime(notification.created_at)}
            </p>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          {!notification.is_read && (
            <button
              type="button"
              onClick={() => onMarkRead(notification.id)}
              title="Mark as read"
              aria-label="Mark notification as read"
              className="rounded-lg border border-slate-200 p-1.5 text-[#0F9D91] transition hover:bg-[#0F9D91]/10"
            >
              <Check className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onDelete(notification.id)}
            title="Dismiss notification"
            aria-label="Delete notification"
            className="rounded-lg border border-slate-200 p-1.5 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
