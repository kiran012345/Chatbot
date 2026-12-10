import { apiClient } from "./api.js";

function getChatSessionId() {
  if (typeof window === "undefined") return null;
  try {
    let sid = window.sessionStorage.getItem("coop_chat_session_id");
    if (!sid) {
      sid = `sess-${Math.random().toString(36).slice(2, 10)}`;
      window.sessionStorage.setItem("coop_chat_session_id", sid);
    }
    return sid;
  } catch {
    return null;
  }
}

/**
 * Send a user question, selected language ('auto' or code), and recent session history
 * to the FastAPI Gemini chat endpoint.
 * @param {{
 *   message: string,
 *   language: string,
 *   history?: Array<{ role: "user" | "assistant", content: string }>,
 *   conversationLanguage?: string | null,
 *   interactionMode?: "text" | "voice"
 * }} payload
 * @returns {Promise<{
 *   success: boolean,
 *   reply: string,
 *   detected_language: string,
 *   response_language: string
 * }>}
 */
export async function sendChatMessage({
  message,
  language,
  history = [],
  conversationLanguage = null,
  interactionMode = "text",
}) {
  try {
    const response = await apiClient.post(
      "/api/chat",
      {
        message,
        language,
        history,
        conversation_language: conversationLanguage,
        interaction_mode: interactionMode,
        session_id: getChatSessionId(),
      },
      { timeout: 35000 }
    );
    return response.data;
  } catch (err) {
    if (err.code === "ECONNABORTED") {
      throw new Error(
        "The request timed out while waiting for the AI assistant. Please try again."
      );
    }

    if (!err.response) {
      throw new Error(
        "Cannot connect to the backend server at http://localhost:8000. Please ensure FastAPI is running."
      );
    }

    const detail =
      err.response?.data?.detail ||
      err.response?.data?.message ||
      `Request failed with status ${err.response.status}.`;
    throw new Error(
      typeof detail === "string" ? detail : JSON.stringify(detail)
    );
  }
}

/**
 * Fetch chatbot readiness status without exposing secrets.
 * @returns {Promise<object>}
 */
export async function fetchChatHealth() {
  const response = await apiClient.get("/api/chat/health");
  return response.data;
}
