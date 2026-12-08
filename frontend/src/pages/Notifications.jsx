import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, Bell, CheckCheck, Settings } from "lucide-react";
import NotificationFilters from "../components/NotificationFilters";
import NotificationList from "../components/NotificationList";
import { useAppContext } from "../context/AppContext";
import {
  deleteNotification,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/notificationService";

export default function Notifications() {
  const navigate = useNavigate();
  const { language } = useAppContext();

  const [filter, setFilter] = useState("All");
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchNotifications({
        filter,
        language,
        page,
        pageSize,
      });
      setItems(data.items || []);
      setTotal(data.total || 0);
      setUnreadCount(data.unread_count || 0);
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          "Unable to load notifications."
      );
    } finally {
      setLoading(false);
    }
  }, [filter, language, page]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleOpenNotification = async (item) => {
    if (!item.is_read) {
      try {
        await markNotificationRead(item.id);
      } catch {
        // Ignore non-fatal read update failure
      }
    }
    if (item.action_url) {
      navigate(item.action_url);
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      await loadNotifications();
    } catch (err) {
      setError(err?.response?.data?.detail || "Unable to mark notification read.");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      await loadNotifications();
    } catch (err) {
      setError(err?.response?.data?.detail || "Unable to mark all as read.");
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteNotification(id);
      await loadNotifications();
    } catch (err) {
      setError(err?.response?.data?.detail || "Unable to delete notification.");
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#123B65]/10 text-[#123B65]">
              <Bell className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#123B65]">
                Notification Center
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Real-time alerts for your grievances, verified government scheme
                guides, knowledge-base updates, and official announcements.
              </p>
              <p className="mt-1 text-xs font-semibold text-[#0F9D91]">
                {unreadCount} unread notification(s)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#123B65] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0c2744]"
              >
                <CheckCheck className="h-4 w-4" />
                <span>Mark All as Read</span>
              </button>
            )}

            <Link
              to="/notifications/settings"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2 text-xs font-semibold text-[#123B65] hover:border-[#0F9D91]"
            >
              <Settings className="h-4 w-4 text-[#0F9D91]" />
              <span>Notification Settings</span>
            </Link>
          </div>
        </div>
      </section>

      <NotificationFilters
        activeFilter={filter}
        onChange={(next) => {
          setFilter(next);
          setPage(1);
        }}
      />

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <NotificationList
        notifications={items}
        loading={loading}
        onOpen={handleOpenNotification}
        onMarkRead={handleMarkRead}
        onDelete={handleDelete}
      />

      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs">
          <span className="text-slate-500">
            Page {page} of {totalPages} ({total} notifications)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-[#123B65] disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-[#123B65] disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
