import { apiClient } from "./api.js";
import { ensureCitizenSession } from "./grievanceService.js";

async function citizenAuthHeaders() {
  const token = await ensureCitizenSession();
  return { Authorization: `Bearer ${token}` };
}

export async function fetchNotifications({
  filter = "All",
  language = null,
  page = 1,
  pageSize = 15,
} = {}) {
  const headers = await citizenAuthHeaders();
  const params = { filter, page, page_size: pageSize };
  if (language && language !== "auto") {
    params.language = language;
  }
  const response = await apiClient.get("/api/notifications/", { params, headers });
  return response.data;
}

export async function fetchUnreadNotificationCount() {
  const headers = await citizenAuthHeaders();
  const response = await apiClient.get("/api/notifications/unread-count", { headers });
  return response.data;
}

export async function markNotificationRead(notificationId) {
  const headers = await citizenAuthHeaders();
  const response = await apiClient.patch(
    `/api/notifications/${notificationId}/read`,
    null,
    { headers }
  );
  return response.data;
}

export async function markAllNotificationsRead() {
  const headers = await citizenAuthHeaders();
  const response = await apiClient.patch("/api/notifications/read-all", null, {
    headers,
  });
  return response.data;
}

export async function deleteNotification(notificationId) {
  const headers = await citizenAuthHeaders();
  const response = await apiClient.delete(
    `/api/notifications/${notificationId}`,
    { headers }
  );
  return response.data;
}

export async function fetchNotificationPreferences() {
  const headers = await citizenAuthHeaders();
  const response = await apiClient.get("/api/notifications/preferences", { headers });
  return response.data;
}

export async function updateNotificationPreferences(payload) {
  const headers = await citizenAuthHeaders();
  const response = await apiClient.put("/api/notifications/preferences", payload, {
    headers,
  });
  return response.data;
}

export function buildNotificationWebSocketUrl(token) {
  const base = apiClient.defaults.baseURL || "http://localhost:8000";
  const wsBase = base.replace(/^http/i, "ws");
  return `${wsBase}/api/notifications/ws?token=${encodeURIComponent(token)}`;
}
