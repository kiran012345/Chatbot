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

export async function sendAgricultureChat(payload) {
  try {
    const res = await apiClient.post("/api/agriculture/chat", payload, {
      timeout: 35000,
    });
    return res.data;
  } catch (err) {
    throw new Error(
      extractError(
        err,
        "Agricultural AI service is temporarily unavailable. Check GEMINI_API_KEY configuration or browse verified modules below."
      )
    );
  }
}

export async function fetchAgricultureHistory({ page = 1, pageSize = 15 } = {}) {
  const res = await apiClient.get("/api/agriculture/history", {
    params: { page, page_size: pageSize },
  });
  return res.data;
}

export async function fetchAgricultureCategories() {
  const res = await apiClient.get("/api/agriculture/categories");
  return res.data;
}

export async function fetchAgriculturalSchemes() {
  const res = await apiClient.get("/api/agriculture/schemes");
  return res.data;
}

export async function fetchSupportedCrops() {
  const res = await apiClient.get("/api/agriculture/crops");
  return res.data;
}

export async function generateCropAdvisory(payload) {
  try {
    const res = await apiClient.post("/api/agriculture/crop-advisory", payload, {
      timeout: 35000,
    });
    return res.data;
  } catch (err) {
    throw new Error(extractError(err, "Failed to generate crop advisory."));
  }
}

export async function listCropAdvisories(params = {}) {
  const res = await apiClient.get("/api/agriculture/crop-advisory", {
    params: cleanParams(params),
  });
  return res.data;
}

export async function listCropDiseases(params = {}) {
  const res = await apiClient.get("/api/agriculture/diseases", {
    params: cleanParams(params),
  });
  return res.data;
}

export async function listPestGuidance(params = {}) {
  const res = await apiClient.get("/api/agriculture/pests", {
    params: cleanParams(params),
  });
  return res.data;
}

export async function fetchSoilHealthGuidance() {
  const res = await apiClient.get("/api/agriculture/soil-health/guidance");
  return res.data;
}

export async function analyzeSoilHealth(payload) {
  try {
    const res = await apiClient.post(
      "/api/agriculture/soil-health/analyze",
      payload
    );
    return res.data;
  } catch (err) {
    throw new Error(extractError(err, "Failed to interpret soil parameters."));
  }
}

export async function fetchWeatherAdvisory({ state = "", district = "" } = {}) {
  const res = await apiClient.get("/api/agriculture/weather", {
    params: cleanParams({ state, district }),
  });
  return res.data;
}
