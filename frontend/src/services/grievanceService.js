import { apiClient, getInMemoryAccessToken } from "./api.js";

let ephemeralSessionToken = "";
let adminSessionMemoryToken = "";

function getStoredCitizenToken() {
  return getInMemoryAccessToken() || ephemeralSessionToken;
}

function setStoredCitizenToken(token) {
  ephemeralSessionToken = token || "";
}

export function getStoredAdminToken() {
  return getInMemoryAccessToken() || adminSessionMemoryToken;
}

export function setStoredAdminToken(token) {
  adminSessionMemoryToken = token || "";
}

/**
 * Return the active in-memory JWT token or obtain an ephemeral session token without touching localStorage.
 */
export async function ensureCitizenSession() {
  const existing = getStoredCitizenToken();
  if (existing) return existing;

  const response = await apiClient.post("/api/auth/session");
  const token = response.data?.token;
  if (token) {
    setStoredCitizenToken(token);
  }
  return token;
}

async function citizenAuthHeaders() {
  const token = await ensureCitizenSession();
  return { Authorization: `Bearer ${token}` };
}

function adminAuthHeaders() {
  const token = getStoredAdminToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// --- Citizen / Member Grievance APIs ---

export async function listMyGrievances({
  status = "All",
  category = "All",
  search = "",
  page = 1,
  pageSize = 10,
} = {}) {
  const headers = await citizenAuthHeaders();
  const params = { page, page_size: pageSize };
  if (status && status !== "All") params.status = status;
  if (category && category !== "All") params.category = category;
  if (search.trim()) params.search = search.trim();

  try {
    const response = await apiClient.get("/api/grievances/", { params, headers });
    return response.data;
  } catch (err) {
    if (err?.response?.status === 401) {
      setStoredCitizenToken("");
      const freshHeaders = await citizenAuthHeaders();
      const retry = await apiClient.get("/api/grievances/", {
        params,
        headers: freshHeaders,
      });
      return retry.data;
    }
    throw err;
  }
}

export async function classifyGrievanceAI(payload) {
  const headers = await citizenAuthHeaders();
  const response = await apiClient.post("/api/grievances/ai-classify", payload, {
    headers,
    timeout: 30000,
  });
  return response.data;
}

export async function submitGrievance(payload) {
  const headers = await citizenAuthHeaders();
  const response = await apiClient.post("/api/grievances/", payload, {
    headers,
    timeout: 30000,
  });
  return response.data;
}

export async function uploadGrievanceAttachments(grievanceId, files) {
  const headers = await citizenAuthHeaders();
  const formData = new FormData();
  files.forEach((file) => formData.append("files", file));

  const response = await apiClient.post(
    `/api/grievances/${grievanceId}/attachments`,
    formData,
    {
      headers: {
        ...headers,
        "Content-Type": "multipart/form-data",
      },
      timeout: 60000,
    }
  );
  return response.data;
}

export async function trackGrievanceById(trackingId) {
  const token = getStoredCitizenToken() || getStoredAdminToken();
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const response = await apiClient.get(
    `/api/grievances/track/${encodeURIComponent(trackingId.trim())}`,
    { headers }
  );
  return response.data;
}

export async function getGrievanceDetails(grievanceId) {
  const headers = await citizenAuthHeaders();
  const response = await apiClient.get(`/api/grievances/${grievanceId}`, {
    headers,
  });
  return response.data;
}

export async function downloadGrievanceAttachment(
  grievanceId,
  attachmentId,
  filename,
  useAdminToken = false
) {
  const headers = useAdminToken
    ? adminAuthHeaders()
    : await citizenAuthHeaders();
  const response = await apiClient.get(
    `/api/grievances/${grievanceId}/attachments/${attachmentId}`,
    {
      headers,
      responseType: "blob",
    }
  );
  const blobUrl = URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
}

// --- Admin Auth & Grievance APIs ---

export async function checkAdminAuthStatus() {
  const response = await apiClient.get("/api/auth/admin/status", {
    headers: adminAuthHeaders(),
  });
  return response.data;
}

export async function loginAdmin({ username, password, accessKey }) {
  const response = await apiClient.post("/api/auth/admin/login", {
    username: username || "",
    password: password || "",
    access_key: accessKey || "",
  });
  if (response.data?.token) {
    setStoredAdminToken(response.data.token);
  }
  return response.data;
}

export function logoutAdmin() {
  setStoredAdminToken("");
}

export async function adminListGrievances({
  status = "All",
  category = "All",
  state = "",
  district = "",
  search = "",
  page = 1,
  pageSize = 15,
} = {}) {
  const params = { page, page_size: pageSize };
  if (status && status !== "All") params.status = status;
  if (category && category !== "All") params.category = category;
  if (state.trim()) params.state = state.trim();
  if (district.trim()) params.district = district.trim();
  if (search.trim()) params.search = search.trim();

  const response = await apiClient.get("/api/admin/grievances/", {
    params,
    headers: adminAuthHeaders(),
  });
  return response.data;
}

export async function adminGetGrievanceDetail(grievanceId) {
  const response = await apiClient.get(`/api/admin/grievances/${grievanceId}`, {
    headers: adminAuthHeaders(),
  });
  return response.data;
}

export async function adminUpdateGrievanceStatus(grievanceId, payload) {
  const response = await apiClient.patch(
    `/api/admin/grievances/${grievanceId}/status`,
    payload,
    { headers: adminAuthHeaders() }
  );
  return response.data;
}

export async function adminAssignGrievance(grievanceId, payload) {
  const response = await apiClient.patch(
    `/api/admin/grievances/${grievanceId}/assign`,
    payload,
    { headers: adminAuthHeaders() }
  );
  return response.data;
}

export async function adminAddGrievanceRemark(grievanceId, payload) {
  const response = await apiClient.post(
    `/api/admin/grievances/${grievanceId}/remarks`,
    payload,
    { headers: adminAuthHeaders() }
  );
  return response.data;
}
