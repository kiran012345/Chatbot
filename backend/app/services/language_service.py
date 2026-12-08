"""Unicode-aware language detection, validation, and Gemini prompt instructions."""

from dataclasses import dataclass

from app.utils.languages import (
    LANGUAGE_ALIASES,
    LANGUAGE_SPECS,
    SUPPORTED_LANGUAGE_CODES,
    LanguageSpec,
)

# Unicode script ranges for supported Indian languages
INDIC_SCRIPT_RANGES: dict[str, tuple[int, int]] = {
    "te": (0x0C00, 0x0C7F),  # Telugu
    "hi": (0x0900, 0x097F),  # Devanagari (Hindi)
    "ta": (0x0B80, 0x0BFF),  # Tamil
    "kn": (0x0C80, 0x0CFF),  # Kannada
    "ml": (0x0D00, 0x0D7F),  # Malayalam
}


@dataclass(frozen=True)
class LanguageResolution:
    """Resolved language decision for a chat request."""

    requested_mode: str
    detected_language: str
    response_language: str
    is_uncertain: bool = False


class LanguageService:
    """Handles language normalization, Unicode script detection, and Gemini instructions."""

    def normalize_language_input(self, value: str | None) -> str | None:
        """Map a language code, English name, native name, or 'auto' to canonical form."""
        if value is None:
            return "auto"
        cleaned = value.strip()
        if not cleaned:
            return "auto"
        return LANGUAGE_ALIASES.get(cleaned.lower()) or LANGUAGE_ALIASES.get(cleaned)

    def is_supported_selection(self, value: str | None) -> bool:
        """Return True if value maps to 'auto' or one of the 6 supported language codes."""
        return self.normalize_language_input(value) is not None

    def get_language_spec(self, code: str) -> LanguageSpec:
        """Return LanguageSpec for a validated language code (defaults to English)."""
        return LANGUAGE_SPECS.get(code, LANGUAGE_SPECS["en"])

    def get_language_name(self, code: str) -> str:
        """Map a language code to its English display name."""
        return self.get_language_spec(code).display_name

    def detect_script_language(self, text: str) -> tuple[str | None, bool]:
        """
        Detect the language of an incoming message using Unicode character ranges.

        Returns (detected_code, is_uncertain).
        Prioritizes supported Indic scripts when mixed with English technical terms
        (e.g., 'Cooperative society registration ఎలా చేయాలి?').
        """
        indic_counts: dict[str, int] = {code: 0 for code in INDIC_SCRIPT_RANGES}
        latin_count = 0
        other_alpha_count = 0

        for ch in text:
            if not ch.isalpha():
                continue
            cp = ord(ch)
            matched_indic = False
            for code, (start, end) in INDIC_SCRIPT_RANGES.items():
                if start <= cp <= end:
                    indic_counts[code] += 1
                    matched_indic = True
                    break
            if matched_indic:
                continue
            if (0x0041 <= cp <= 0x005A) or (0x0061 <= cp <= 0x007A):
                latin_count += 1
            else:
                other_alpha_count += 1

        # Pick the dominant supported Indic script when present (handles mixed-language queries)
        top_indic_code, top_indic_count = max(
            indic_counts.items(), key=lambda item: item[1]
        )
        if top_indic_count >= 1:
            return top_indic_code, False

        # Pure or predominantly Latin script -> English
        if latin_count >= 2 and other_alpha_count == 0:
            return "en", False

        # Short single-letter Latin or non-supported alphabetic scripts or punctuation-only
        if latin_count == 1 and other_alpha_count == 0:
            return "en", True

        return None, True

    def resolve_languages(
        self,
        message: str,
        requested_language: str,
        conversation_language: str | None = None,
    ) -> LanguageResolution:
        """
        Resolve detected_language and response_language for a request.

        - In manual mode (en/te/hi/ta/kn/ml), always prioritize the selected language.
        - In auto mode, detect the user's language, falling back to conversation_language
          if the current message has uncertain script, or flagging uncertainty.
        """
        detected_code, is_uncertain = self.detect_script_language(message)

        if requested_language != "auto":
            return LanguageResolution(
                requested_mode=requested_language,
                detected_language=detected_code or requested_language,
                response_language=requested_language,
                is_uncertain=False,
            )

        # Automatic mode
        if detected_code is not None and not is_uncertain:
            return LanguageResolution(
                requested_mode="auto",
                detected_language=detected_code,
                response_language=detected_code,
                is_uncertain=False,
            )

        # Fallback to ongoing conversation language if available in auto mode
        if conversation_language and conversation_language in SUPPORTED_LANGUAGE_CODES:
            return LanguageResolution(
                requested_mode="auto",
                detected_language=detected_code or conversation_language,
                response_language=conversation_language,
                is_uncertain=False,
            )

        return LanguageResolution(
            requested_mode="auto",
            detected_language="unknown",
            response_language="en",
            is_uncertain=True,
        )

    def build_language_instruction(self, response_language_code: str, mode: str) -> str:
        """Generate Gemini response instructions for the target language."""
        spec = self.get_language_spec(response_language_code)
        mode_note = (
            "Automatic language detection selected this response language based on the user's message."
            if mode == "auto"
            else f"The user explicitly selected {spec.display_name} ({spec.native_name}); always prioritize responding in {spec.display_name}."
        )

        return (
            f"Language and clarity requirements:\n"
            f"- Target response language: {spec.display_name} ({spec.native_name}).\n"
            f"- {mode_note}\n"
            f"- {spec.response_instruction}\n"
            f"- Understand mixed-language questions (for example, English terms inside an Indian language sentence) "
            f"without losing meaning.\n"
            f"- Explain legal and government terms in simple words while keeping standard English technical terms "
            f"in parentheses when helpful.\n"
            f"- Even if earlier conversation turns used another language, write this reply in {spec.display_name}."
        )

    def get_uncertain_language_prompt(self) -> str:
        """Return a clear multi-script prompt asking the user to pick a preferred language."""
        return (
            "I could not confidently determine your preferred language from that message. "
            "Please select one of the supported languages from the language selector "
            "(English, తెలుగు, हिन्दी, தமிழ், ಕನ್ನಡ, or മലയാളം) or ask your question in that script."
        )

    def get_supported_languages_metadata(self) -> list[dict]:
        """Return public metadata for all supported languages."""
        return [
            {
                "code": spec.code,
                "display_name": spec.display_name,
                "native_name": spec.native_name,
                "welcome_message": spec.welcome_message,
                "placeholder": spec.placeholder,
                "suggested_questions": list(spec.suggested_questions),
            }
            for spec in (LANGUAGE_SPECS[c] for c in SUPPORTED_LANGUAGE_CODES)
        ]


language_service = LanguageService()
