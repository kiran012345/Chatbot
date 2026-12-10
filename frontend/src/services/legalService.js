import { apiClient } from "./api";

export async function fetchLegalCategories() {
  const response = await apiClient.get("/api/legal/categories");
  return response.data;
}

export async function fetchLegalJurisdictions() {
  const response = await apiClient.get("/api/legal/jurisdictions");
  return response.data;
}

export async function fetchLegalTopicDetail(topicId, jurisdictionId = "central-mscs") {
  const response = await apiClient.get(
    `/api/legal/topics/${encodeURIComponent(topicId)}`,
    { params: { jurisdiction_id: jurisdictionId } }
  );
  return response.data;
}

export async function generateRegistrationGuide({
  jurisdictionId,
  societyType,
  language,
}) {
  const response = await apiClient.post(
    "/api/legal/registration-guide",
    {
      jurisdiction_id: jurisdictionId,
      society_type: societyType,
      language,
    },
    { timeout: 30000 }
  );
  return response.data;
}

export async function askLegalQuestion({
  question,
  jurisdictionId,
  topicId = null,
  language = "auto",
}) {
  const response = await apiClient.post(
    "/api/legal/ask",
    {
      question,
      jurisdiction_id: jurisdictionId,
      topic_id: topicId,
      language,
    },
    { timeout: 35000 }
  );
  return response.data;
}
