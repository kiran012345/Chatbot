import { apiClient } from "./api.js";
import { getStoredAdminToken } from "./grievanceService.js";

function adminAuthConfig(params = {}) {
  const token = getStoredAdminToken();
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(
      ([, v]) => v !== undefined && v !== null && String(v).trim() !== ""
    )
  );
  return {
    params: cleanParams,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    timeout: 15000,
  };
}

function extractApiError(err, fallback) {
  if (err?.response?.status === 401 || err?.response?.status === 403) {
    return "Admin authentication is required or your session has expired. Please sign in again.";
  }
  const detail = err?.response?.data?.detail;
  return typeof detail === "string" && detail ? detail : fallback;
}

export async function fetchAnalyticsOverview(params = {}) {
  try {
    const res = await apiClient.get("/api/analytics/overview", adminAuthConfig(params));
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, "Failed to load analytics overview."));
  }
}

export async function fetchGrievanceAnalytics(params = {}) {
  try {
    const res = await apiClient.get("/api/analytics/grievances", adminAuthConfig(params));
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, "Failed to load grievance analytics."));
  }
}

export async function fetchSchemeAnalytics(params = {}) {
  try {
    const res = await apiClient.get("/api/analytics/schemes", adminAuthConfig(params));
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, "Failed to load scheme analytics."));
  }
}

export async function fetchChatbotAnalytics(params = {}) {
  try {
    const res = await apiClient.get("/api/analytics/chatbot", adminAuthConfig(params));
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, "Failed to load chatbot & RAG analytics."));
  }
}

export async function fetchLanguageAnalytics(params = {}) {
  try {
    const res = await apiClient.get("/api/analytics/languages", adminAuthConfig(params));
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, "Failed to load multilingual analytics."));
  }
}

export async function fetchVoiceAnalytics(params = {}) {
  try {
    const res = await apiClient.get("/api/analytics/voice", adminAuthConfig(params));
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, "Failed to load voice analytics."));
  }
}

export async function fetchNotificationAnalytics(params = {}) {
  try {
    const res = await apiClient.get("/api/analytics/notifications", adminAuthConfig(params));
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, "Failed to load notification analytics."));
  }
}

export async function fetchTrendsAnalytics(params = {}) {
  try {
    const res = await apiClient.get("/api/analytics/trends", adminAuthConfig(params));
    return res.data;
  } catch (err) {
    throw new Error(extractApiError(err, "Failed to load trend analytics."));
  }
}
