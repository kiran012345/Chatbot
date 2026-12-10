import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import { ensureCitizenSession } from "../services/grievanceService";
import {
  buildNotificationWebSocketUrl,
  fetchNotifications,
  fetchUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/notificationService";

function formatShortTime(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString([], {
    month: "short",
    day: "numeric",
  });
}

export default function NotificationBell() {
  const navigate = useNavigate();
  const { language } = useAppContext();
  const { isAuthenticated } = useAuth();

  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentItems, setRecentItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const containerRef = useRef(null);
  const wsRef = useRef(null);

  const loadUnreadCount = useCallback(async () => {
    try {
      const data = await fetchUnreadNotificationCount();
      setUnreadCount(data.unread_count || 0);
    } catch {
      // Ignore if backend offline
    }
  }, []);

  const loadRecentNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchNotifications({
        filter: "All",
        language,
        page: 1,
        pageSize: 5,
      });
      setRecentItems(data.items || []);
      setUnreadCount(data.unread_count || 0);
    } catch {
      // Keep existing items if offline
    } finally {
      setLoading(false);
    }
  }, [language]);

  // Initial load + authenticated WebSocket subscription + 30s fallback refresh
  useEffect(() => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      setRecentItems([]);
      return undefined;
    }

    let active = true;
    let reconnectTimer = null;

    loadUnreadCount();
    const pollTimer = setInterval(loadUnreadCount, 30000);

    async function connectWs() {
      try {
        const token = await ensureCitizenSession();
        if (!active || !token) return;
        const ws = new WebSocket(buildNotificationWebSocketUrl(token));
        wsRef.current = ws;

        ws.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data);
            if (payload.type === "notification") {
              if (typeof payload.unread_count === "number") {
                setUnreadCount(payload.unread_count);
              } else {
                setUnreadCount((c) => c + 1);
              }
              if (payload.notification) {
                setRecentItems((prev) =>
                  [payload.notification, ...prev.filter((p) => p.id !== payload.notification.id)].slice(0, 5)
                );
              }
            }
          } catch {
            // Ignore malformed WS frames
          }
        };

        ws.onclose = () => {
          if (active) {
            reconnectTimer = setTimeout(connectWs, 10000);
          }
        };
      } catch {
        // Ignore WS connection errors when backend offline
      }
    }

    connectWs();

    return () => {
      active = false;
      clearInterval(pollTimer);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // Ignore
        }
      }
    };
  }, [isAuthenticated, loadUnreadCount]);

  useEffect(() => {
    function handleOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function handleEscape(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      loadRecentNotifications();
    }
  };

  const handleNotificationClick = async (item) => {
    setOpen(false);
    if (!item.is_read) {
      try {
        await markNotificationRead(item.id);
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // Ignore
      }
    }
    navigate(item.action_url || "/notifications");
  };

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsRead();
      setUnreadCount(0);
      setRecentItems((prev) => prev.map((it) => ({ ...it, is_read: true })));
    } catch {
      // Ignore
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Open notifications"
        aria-expanded={open}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-[#F5F7FA] hover:text-[#123B65]"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#0F9D91] px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-3 shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div>
              <p className="text-sm font-semibold text-[#123B65]">
                Notifications
              </p>
              <p className="text-[11px] text-slate-400">
                {unreadCount} unread alert(s)
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0F9D91] hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          <div className="mt-2 max-h-80 space-y-1.5 overflow-y-auto">
            {loading ? (
              <div className="flex items-center gap-2 py-6 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-[#0F9D91]" />
                <span>Loading alerts...</span>
              </div>
            ) : recentItems.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No notifications yet.
              </p>
            ) : (
              recentItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNotificationClick(item)}
                  className={`block w-full rounded-xl p-2.5 text-left transition hover:bg-[#F5F7FA] ${
                    item.is_read ? "opacity-80" : "bg-[#0F9D91]/5"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-semibold text-[#123B65]">
                      {item.title}
                    </p>
                    <span className="shrink-0 text-[10px] text-slate-400">
                      {formatShortTime(item.created_at)}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">
                    {item.message}
                  </p>
                </button>
              ))
            )}
          </div>

          <div className="mt-2 border-t border-slate-100 pt-2 text-center">
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="block rounded-xl py-1.5 text-xs font-semibold text-[#0F9D91] hover:bg-[#F5F7FA]"
            >
              View All Notifications →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
