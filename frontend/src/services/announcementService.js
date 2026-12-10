import { apiClient } from "./api.js";
import { getStoredAdminToken } from "./grievanceService.js";

function adminHeaders() {
  const token = getStoredAdminToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchPublishedAnnouncements({
  category = "All",
  audience = "All",
  state = "All",
  page = 1,
  pageSize = 15,
} = {}) {
  const params = { page, page_size: pageSize };
  if (category && category !== "All") params.category = category;
  if (audience && audience !== "All") params.audience = audience;
  if (state && state !== "All") params.state = state;

  const response = await apiClient.get("/api/announcements/", { params });
  return response.data;
}

export async function fetchPublishedAnnouncementDetail(announcementId) {
  const response = await apiClient.get(`/api/announcements/${announcementId}`);
  return response.data;
}

// --- Admin Endpoints ---

export async function adminListAnnouncements({ page = 1, pageSize = 20 } = {}) {
  const response = await apiClient.get("/api/admin/announcements/", {
    params: { page, page_size: pageSize },
    headers: adminHeaders(),
  });
  return response.data;
}

export async function adminCreateAnnouncement(payload) {
  const response = await apiClient.post("/api/admin/announcements/", payload, {
    headers: adminHeaders(),
  });
  return response.data;
}

export async function adminEditAnnouncement(announcementId, payload) {
  const response = await apiClient.patch(
    `/api/admin/announcements/${announcementId}`,
    payload,
    { headers: adminHeaders() }
  );
  return response.data;
}

export async function adminPublishAnnouncement(announcementId) {
  const response = await apiClient.post(
    `/api/admin/announcements/${announcementId}/publish`,
    null,
    { headers: adminHeaders() }
  );
  return response.data;
}

export async function adminArchiveAnnouncement(announcementId) {
  const response = await apiClient.post(
    `/api/admin/announcements/${announcementId}/archive`,
    null,
    { headers: adminHeaders() }
  );
  return response.data;
}
