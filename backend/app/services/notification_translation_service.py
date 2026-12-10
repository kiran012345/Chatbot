"""Multilingual notification translation service preserving tracking IDs, dates, and URLs."""

import json
import re

from app.services.gemini_service import GeminiServiceError, gemini_service
from app.services.language_service import language_service

# Approved template translations for core grievance lifecycle events
GRIEVANCE_TITLE_TEMPLATES: dict[str, dict[str, str]] = {
    "submitted": {
        "en": "Grievance Registered",
        "te": "ఫిర్యాదు నమోదైంది",
        "hi": "शिकायत दर्ज हो गई",
        "ta": "புகார் பதிவு செய்யப்பட்டது",
        "kn": "ದೂರು ದಾಖಲಾಗಿದೆ",
        "ml": "പരാതി രജിസ്റ്റർ ചെയ്തു",
    },
    "status_updated": {
        "en": "Grievance Status Updated",
        "te": "ఫిర్యాదు స్థితి నవీకరించబడింది",
        "hi": "शिकायत की स्थिति अपडेट की गई",
        "ta": "புகார் நிலை புதுப்பிக்கப்பட்டது",
        "kn": "ದೂರಿನ ಸ್ಥಿತಿ ನವೀಕರಿಸಲಾಗಿದೆ",
        "ml": "പരാതിയുടെ നില പുതുക്കി",
    },
    "assigned": {
        "en": "Grievance Assigned to Department",
        "te": "ఫిర్యాదు శాఖకు కేటాయించబడింది",
        "hi": "शिकायत विभाग को सौंपी गई",
        "ta": "புகார் துறைக்கு ஒதுக்கப்பட்டது",
        "kn": "ದೂರನ್ನು ಇಲಾಖೆಗೆ ನಿಯೋಜಿಸಲಾಗಿದೆ",
        "ml": "പരാതി വകുപ്പിന് കൈമാറി",
    },
    "resolved": {
        "en": "Grievance Resolved",
        "te": "ఫిర్యాదు పరిష్కరించబడింది",
        "hi": "शिकायत का समाधान हो गया",
        "ta": "புகார் தீர்க்கப்பட்டது",
        "kn": "ದೂರು ಪರಿಹಾರವಾಗಿದೆ",
        "ml": "പരാതി പരിഹരിച്ചു",
    },
    "rejected": {
        "en": "Grievance Rejected",
        "te": "ఫిర్యాదు తిరస్కరించబడింది",
        "hi": "शिकायत अस्वीकृत की गई",
        "ta": "புகார் நிராகரிக்கப்பட்டது",
        "kn": "ದೂರು ತಿರಸ್ಕರಿಸಲಾಗಿದೆ",
        "ml": "പരാതി നിരസിച്ചു",
    },
}


class NotificationTranslationService:
    """Translates notification titles & messages cleanly while preserving original text."""

    @staticmethod
    def build_grievance_message(
        event_key: str,
        tracking_id: str,
        status: str,
        language: str,
        extra_note: str = "",
    ) -> tuple[str, str, str, str]:
        """
        Return (title, message, original_title, original_message) for a grievance event.
        Tracking IDs are always preserved verbatim.
        """
        orig_title = GRIEVANCE_TITLE_TEMPLATES[event_key]["en"]
        if event_key == "submitted":
            orig_msg = (
                f"Your grievance {tracking_id} has been registered with status Submitted."
            )
        elif event_key == "assigned":
            orig_msg = (
                f"Your grievance {tracking_id} is now Assigned{f' ({extra_note})' if extra_note else ''}."
            )
        else:
            orig_msg = (
                f"Your grievance {tracking_id} is now {status}."
                + (f" Update: {extra_note}" if extra_note else "")
            )

        norm_lang = language_service.normalize_language_input(language) or "en"
        if norm_lang == "auto":
            norm_lang = "en"

        if norm_lang == "en":
            return orig_title, orig_msg, orig_title, orig_msg

        loc_title = GRIEVANCE_TITLE_TEMPLATES.get(event_key, {}).get(norm_lang, orig_title)

        if norm_lang == "te":
            if event_key == "submitted":
                loc_msg = f"మీ ఫిర్యాదు {tracking_id} విజయవంతంగా నమోదైంది (స్థితి: Submitted)."
            elif event_key == "assigned":
                loc_msg = f"మీ ఫిర్యాదు {tracking_id} సంబంధిత శాఖకు కేటాయించబడింది ({extra_note or 'Assigned'})."
            else:
                loc_msg = f"మీ ఫిర్యాదు {tracking_id} ప్రస్తుత స్థితి: {status}." + (f" వివరణ: {extra_note}" if extra_note else "")
            return loc_title, loc_msg, orig_title, orig_msg

        if norm_lang == "hi":
            if event_key == "submitted":
                loc_msg = f"आपकी शिकायत {tracking_id} सफलतापूर्वक दर्ज हो गई है (स्थिति: Submitted)।"
            elif event_key == "assigned":
                loc_msg = f"आपकी शिकायत {tracking_id} विभाग को सौंप दी गई है ({extra_note or 'Assigned'})।"
            else:
                loc_msg = f"आपकी शिकायत {tracking_id} की वर्तमान स्थिति अब {status} है।" + (f" अपडेट: {extra_note}" if extra_note else "")
            return loc_title, loc_msg, orig_title, orig_msg

        if norm_lang == "ta":
            if event_key == "submitted":
                loc_msg = f"உங்கள் புகார் {tracking_id} வெற்றிகரமாக பதிவு செய்யப்பட்டது (நிலை: Submitted)."
            else:
                loc_msg = f"உங்கள் புகார் {tracking_id} தற்போதைய நிலை: {status}." + (f" தகவல்: {extra_note}" if extra_note else "")
            return loc_title, loc_msg, orig_title, orig_msg

        if norm_lang == "kn":
            if event_key == "submitted":
                loc_msg = f"ನಿಮ್ಮ ದೂರು {tracking_id} ಯಶಸ್ವಿಯಾಗಿ ದಾಖಲಾಗಿದೆ (ಸ್ಥಿತಿ: Submitted)."
            else:
                loc_msg = f"ನಿಮ್ಮ ದೂರು {tracking_id} ಈಗ {status} ಸ್ಥಿತಿಯಲ್ಲಿದೆ." + (f" ಮಾಹಿತಿ: {extra_note}" if extra_note else "")
            return loc_title, loc_msg, orig_title, orig_msg

        if norm_lang == "ml":
            if event_key == "submitted":
                loc_msg = f"നിങ്ങളുടെ പരാതി {tracking_id} വിജയകരമായി രജിസ്റ്റർ ചെയ്തു (നില: Submitted)."
            else:
                loc_msg = f"നിങ്ങളുടെ പരാതി {tracking_id} ഇപ്പോൾ {status} നിലയിലാണ്." + (f" വിവരം: {extra_note}" if extra_note else "")
            return loc_title, loc_msg, orig_title, orig_msg

        return orig_title, orig_msg, orig_title, orig_msg

    def translate_notification_text(
        self,
        title: str,
        message: str,
        target_language: str,
    ) -> tuple[str, str]:
        """
        Translate general notification title & message via Gemini if configured.
        Falls back gracefully to original text on any error.
        """
        norm_lang = language_service.normalize_language_input(target_language) or "en"
        if norm_lang in ("en", "auto"):
            return title, message

        if not gemini_service.is_configured:
            return title, message

        lang_name = language_service.get_language_name(norm_lang)
        system_instruction = (
            f"Translate the notification title and message into natural {lang_name}. "
            "Preserve official government scheme names, legal terms (with English in parentheses if helpful), "
            "tracking IDs (like GRV-2026-000001), dates, and URLs verbatim. "
            "Return ONLY JSON: {\"title\": \"...\", \"message\": \"...\"}."
        )
        prompt = json.dumps({"title": title, "message": message}, ensure_ascii=False)
        try:
            raw = gemini_service.generate_reply(
                message=prompt,
                response_language=norm_lang,
                mode="manual",
                custom_system_instruction=system_instruction,
            )
            cleaned = raw.strip()
            match = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", cleaned, re.DOTALL)
            if match:
                cleaned = match.group(1)
            parsed = json.loads(cleaned)
            t_title = str(parsed.get("title") or "").strip() or title
            t_msg = str(parsed.get("message") or "").strip() or message
            return t_title, t_msg
        except (GeminiServiceError, Exception):
            return title, message


notification_translation_service = NotificationTranslationService()
