"""Compatibility wrapper delegating AI status checks to GeminiService."""

from app.services.gemini_service import GeminiService, gemini_service


class GeminiAIService(GeminiService):
    """Alias wrapper retained for Task 1 health-route compatibility."""

    def get_status(self) -> dict[str, str | bool]:
        status = super().get_status()
        return {
            "provider": status["service"],
            "model": status["model"],
            "configured": status["configured"],
        }


ai_service = GeminiAIService()
