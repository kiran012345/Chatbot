import { apiClient } from "./api.js";
import { getStoredAdminToken } from "./grievanceService.js";

function reportRequestConfig(params = {}, extra = {}) {
  const token = getStoredAdminToken();
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(
      ([, v]) => v !== undefined && v !== null && String(v).trim() !== ""
    )
  );
  return {
    params: cleanParams,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    timeout: 20000,
    ...extra,
  };
}

function extractReportError(err, fallback) {
  if (err?.response?.status === 401 || err?.response?.status === 403) {
    return "Admin authentication required to view or export reports.";
  }
  const detail = err?.response?.data?.detail;
  return typeof detail === "string" && detail ? detail : fallback;
}

export async function fetchGrievanceReport(params = {}) {
  try {
    const res = await apiClient.get("/api/reports/grievances", reportRequestConfig(params));
    return res.data;
  } catch (err) {
    throw new Error(extractReportError(err, "Failed to load grievance report."));
  }
}

export async function fetchSchemeReport(params = {}) {
  try {
    const res = await apiClient.get("/api/reports/schemes", reportRequestConfig(params));
    return res.data;
  } catch (err) {
    throw new Error(extractReportError(err, "Failed to load scheme report."));
  }
}

function triggerBrowserDownload(blob, filename) {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => window.URL.revokeObjectURL(url), 1000);
}

export async function downloadReportCSV(params = {}) {
  try {
    const res = await apiClient.get(
      "/api/reports/export/csv",
      reportRequestConfig(params, { responseType: "blob" })
    );
    const reportType = params.report_type || "summary";
    const today = new Date().toISOString().slice(0, 10);
    triggerBrowserDownload(
      new Blob([res.data], { type: "text/csv;charset=utf-8;" }),
      `cooperative_${reportType}_report_${today}.csv`
    );
  } catch (err) {
    throw new Error(extractReportError(err, "Failed to export CSV report."));
  }
}

export async function downloadReportPDF(params = {}) {
  try {
    const res = await apiClient.get(
      "/api/reports/export/pdf",
      reportRequestConfig(params, { responseType: "blob" })
    );
    const reportType = params.report_type || "summary";
    const today = new Date().toISOString().slice(0, 10);
    triggerBrowserDownload(
      new Blob([res.data], { type: "application/pdf" }),
      `cooperative_${reportType}_report_${today}.pdf`
    );
  } catch (err) {
    throw new Error(extractReportError(err, "Failed to export PDF report."));
  }
}
