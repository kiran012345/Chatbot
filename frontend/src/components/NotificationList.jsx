import { Loader2 } from "lucide-react";
import NotificationCard from "./NotificationCard";

export default function NotificationList({
  notifications,
  loading,
  onOpen,
  onMarkRead,
  onDelete,
}) {
  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin text-[#0F9D91]" />
        <span>Loading notifications...</span>
      </div>
    );
  }

  if (!notifications.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
        <p className="text-sm font-semibold text-[#123B65]">
          No notifications in this view
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Updates from your grievances, verified government schemes, and published
          announcements will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {notifications.map((item) => (
        <NotificationCard
          key={item.id}
          notification={item}
          onOpen={onOpen}
          onMarkRead={onMarkRead}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
