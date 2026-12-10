import { apiClient } from "./api";

export async function fetchSchemes({
  search = "",
  category = "All",
  state = "All",
  level = "All",
} = {}) {
  const params = {};
  if (search.trim()) params.search = search.trim();
  if (category && category !== "All") params.category = category;
  if (state && state !== "All") params.state = state;
  if (level && level !== "All") params.level = level;

  const response = await apiClient.get("/api/schemes", { params });
  return response.data;
}

export async function fetchSchemeCategories() {
  const response = await apiClient.get("/api/schemes/categories");
  return response.data;
}

export async function fetchSchemeDetail(schemeId) {
  const response = await apiClient.get(
    `/api/schemes/${encodeURIComponent(schemeId)}`
  );
  return response.data;
}

export async function evaluateSchemeEligibility(payload) {
  const response = await apiClient.post("/api/schemes/eligibility", payload, {
    timeout: 30000,
  });
  return response.data;
}

export async function explainSchemeInLanguage(schemeId, language) {
  const response = await apiClient.post(
    `/api/schemes/${encodeURIComponent(schemeId)}/explain`,
    { language },
    { timeout: 35000 }
  );
  return response.data;
}
