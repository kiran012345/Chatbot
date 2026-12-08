import { apiClient } from "./api.js";

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, v]) => v !== undefined && v !== null && String(v).trim() !== ""
    )
  );
}

function extractError(err, fallback) {
  const detail = err?.response?.data?.detail;
  if (typeof detail === "string" && detail) return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((d) => d.msg || "").filter(Boolean).join("; ") || fallback;
  }
  return fallback;
}

// --- Public Cooperative Directory APIs ---

export async function listCooperatives(params = {}) {
  const res = await apiClient.get("/api/cooperatives/", {
    params: cleanParams(params),
  });
  return res.data;
}

export async function searchCooperatives(params = {}) {
  const res = await apiClient.get("/api/cooperatives/search", {
    params: cleanParams(params),
  });
  return res.data;
}

export async function fetchCooperativeCategories() {
  const res = await apiClient.get("/api/cooperatives/categories");
  return res.data;
}

export async function fetchCooperativeLocations() {
  const res = await apiClient.get("/api/cooperatives/locations");
  return res.data;
}

export async function fetchCooperativeDetails(societyId) {
  try {
    const res = await apiClient.get(`/api/cooperatives/${societyId}`);
    return res.data;
  } catch (err) {
    throw new Error(extractError(err, "Failed to load cooperative society details."));
  }
}

export async function fetchCooperativeServices(societyId) {
  const res = await apiClient.get(`/api/cooperatives/${societyId}/services`);
  return res.data;
}

export async function fetchCooperativeDocuments(societyId) {
  const res = await apiClient.get(`/api/cooperatives/${societyId}/documents`);
  return res.data;
}

export function getCooperativeDocumentUrl(societyId, documentId) {
  const base = apiClient.defaults.baseURL || "http://localhost:8000";
  return `${base}/api/cooperatives/${societyId}/documents/${documentId}/download`;
}

// --- Membership Guidance & AI Q&A ---

export async function fetchMembershipGuide({
  jurisdictionId = "central-mscs",
  societyType = "Primary Agricultural Credit Societies (PACS)",
  language = "en",
} = {}) {
  const res = await apiClient.get("/api/cooperatives/membership-guide", {
    params: {
      jurisdiction_id: jurisdictionId,
      society_type: societyType,
      language,
    },
  });
  return res.data;
}

export async function askMembershipQuestion({
  question,
  jurisdictionId = "central-mscs",
  societyType = "Primary Agricultural Credit Societies (PACS)",
  language = "auto",
}) {
  try {
    const res = await apiClient.post(
      "/api/cooperatives/membership-ask",
      {
        question,
        jurisdiction_id: jurisdictionId,
        society_type: societyType,
        language,
      },
      { timeout: 35000 }
    );
    return res.data;
  } catch (err) {
    throw new Error(
      extractError(err, "Unable to answer membership question right now.")
    );
  }
}

// --- Admin Directory Management APIs ---

export async function adminListCooperatives(params = {}) {
  try {
    const res = await apiClient.get("/api/admin/cooperatives/", {
      params: cleanParams(params),
    });
    return res.data;
  } catch (err) {
    throw new Error(extractError(err, "Failed to load directory records."));
  }
}

export async function adminCreateCooperative(payload) {
  try {
    const res = await apiClient.post("/api/admin/cooperatives/", payload);
    return res.data;
  } catch (err) {
    throw new Error(extractError(err, "Failed to create cooperative record."));
  }
}

export async function adminUpdateCooperative(societyId, payload) {
  try {
    const res = await apiClient.patch(
      `/api/admin/cooperatives/${societyId}`,
      payload
    );
    return res.data;
  } catch (err) {
    throw new Error(extractError(err, "Failed to update cooperative record."));
  }
}

export async function adminUpdateVerification(societyId, payload) {
  try {
    const res = await apiClient.patch(
      `/api/admin/cooperatives/${societyId}/verification`,
      payload
    );
    return res.data;
  } catch (err) {
    throw new Error(extractError(err, "Failed to update verification status."));
  }
}

export async function adminUpdateServices(societyId, payload) {
  try {
    const res = await apiClient.post(
      `/api/admin/cooperatives/${societyId}/services`,
      payload
    );
    return res.data;
  } catch (err) {
    throw new Error(extractError(err, "Failed to update society services."));
  }
}

export async function adminUploadCooperativeDocuments(
  societyId,
  files,
  isPublic = true
) {
  try {
    const formData = new FormData();
    files.forEach((f) => formData.append("files", f));
    formData.append("is_public", String(Boolean(isPublic)));
    const res = await apiClient.post(
      `/api/admin/cooperatives/${societyId}/documents`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 60000,
      }
    );
    return res.data;
  } catch (err) {
    throw new Error(extractError(err, "Failed to upload supporting document."));
  }
}

export async function adminGetAuditLogs(societyId) {
  try {
    const res = await apiClient.get(
      `/api/admin/cooperatives/${societyId}/audit`
    );
    return res.data;
  } catch (err) {
    throw new Error(extractError(err, "Failed to load audit log."));
  }
}
