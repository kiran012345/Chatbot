import { apiClient } from "./api.js";
import { fetchChatHealth, sendChatMessage } from "./chatService.js";
import { ensureCitizenSession } from "./grievanceService.js";

/**
 * Clean AI response text for natural SpeechSynthesis playback.
 * Excludes source citations unless explicitly requested.
 */
export function prepareSpeechText({
  text,
  includeCitations = false,
  sources = [],
}) {
  if (!text) return "";

  const cleaned = text
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (includeCitations && Array.isArray(sources) && sources.length > 0) {
    const citedList = sources
      .map((src) => `${src.document_name}, page ${src.page}`)
      .join("; ");
    return `${cleaned}. Sources: ${citedList}.`;
  }

  return cleaned;
}

/**
 * Submit recognized voice text or typed fallback text through the existing
 * multilingual Gemini + RAG chat endpoint.
 */
export async function sendVoiceQuery({
  message,
  language,
  history = [],
  conversationLanguage = null,
  interactionMode = "voice",
}) {
  return sendChatMessage({
    message,
    language,
    history,
    conversationLanguage,
    interactionMode,
  });
}

export async function trackVoiceTelemetry({
  eventKind = "recognition",
  language = "en",
  success = true,
}) {
  try {
    const token = await ensureCitizenSession();
    await apiClient.post(
      "/api/analytics/track-voice",
      {
        event_kind: eventKind,
        language: language === "auto" ? "en" : language,
        success: Boolean(success),
      },
      {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 8000,
      }
    );
  } catch {
    // Non-blocking privacy-safe telemetry
  }
}

export async function checkVoiceBackendStatus() {
  return fetchChatHealth();
}
