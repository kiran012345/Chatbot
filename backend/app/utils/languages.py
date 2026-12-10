"""Centralized multilingual configuration for Cooperative Connect."""

from dataclasses import dataclass


@dataclass(frozen=True)
class LanguageSpec:
    """Configuration metadata for a supported language."""

    code: str
    display_name: str
    native_name: str
    welcome_message: str
    placeholder: str
    suggested_questions: tuple[str, ...]
    response_instruction: str


LANGUAGE_SPECS: dict[str, LanguageSpec] = {
    "en": LanguageSpec(
        code="en",
        display_name="English",
        native_name="English",
        welcome_message=(
            "Welcome to Cooperative Connect AI. Ask any question about cooperative society "
            "registration, cooperative laws, government schemes, PMFBY crop insurance, "
            "financial literacy, or grievance procedures."
        ),
        placeholder="Ask in English (Enter to send, Shift+Enter for new line)...",
        suggested_questions=(
            "What is a cooperative society?",
            "How can I register a cooperative society?",
            "Explain PMFBY benefits.",
            "How do I file a grievance?",
        ),
        response_instruction=(
            "Respond clearly in natural, simple English. Preserve exact statutory or scheme terms "
            "and explain legal concepts using practical examples."
        ),
    ),
    "te": LanguageSpec(
        code="te",
        display_name="Telugu",
        native_name="తెలుగు",
        welcome_message=(
            "కోఆపరేటివ్ కనెక్ట్ AIకి స్వాగతం. సహకార సంఘాల నమోదు, సహకార చట్టాలు, "
            "ప్రభుత్వ పథకాలు, PMFBY పంట బీమా, ఆర్థిక అవగాహన లేదా ఫిర్యాదు విధానాలపై మీ ప్రశ్నలను అడగండి."
        ),
        placeholder="తెలుగులో మీ ప్రశ్నను టైప్ చేయండి (పంపడానికి Enter నొక్కండి)...",
        suggested_questions=(
            "సహకార సంఘం అంటే ఏమిటి?",
            "సహకార సంఘం registration ఎలా చేయాలి?",
            "రైతులకు అందుబాటులో ఉన్న ప్రభుత్వ పథకాలు ఏమిటి?",
            "PMFBY పంట బీమా ప్రయోజనాలు వివరించండి.",
        ),
        response_instruction=(
            "Respond clearly in natural, everyday Telugu (తెలుగు script). Do not mix English sentences "
            "unnecessarily, but keep standard technical legal or scheme terms in English in parentheses "
            "where helpful (for example: సహకార సంఘం నమోదు (Cooperative Society Registration), "
            "PMFBY). Explain technical terms simply and do not claim perfect translation accuracy."
        ),
    ),
    "hi": LanguageSpec(
        code="hi",
        display_name="Hindi",
        native_name="हिन्दी",
        welcome_message=(
            "कोऑपरेटिव कनेक्ट AI में आपका स्वागत है। सहकारी समिति पंजीकरण, सहकारी कानून, "
            "सरकारी योजनाओं, PMFBY फसल बीमा, वित्तीय साक्षरता या शिकायत प्रक्रिया के बारे में पूछें।"
        ),
        placeholder="हिन्दी में अपना प्रश्न लिखें (भेजने के लिए Enter दबाएं)...",
        suggested_questions=(
            "सहकारी समिति क्या है?",
            "सहकारी समिति का पंजीकरण कैसे करें?",
            "PMFBY योजना क्या है?",
            "शिकायत कैसे दर्ज करें?",
        ),
        response_instruction=(
            "Respond clearly in natural, simple Hindi (Devanagari script). Avoid unnecessary language "
            "mixing, while keeping official legal or scheme terms in English in parentheses where useful "
            "(for example: सहकारी समिति (Cooperative Society), PMFBY). Do not claim perfect translation accuracy."
        ),
    ),
    "ta": LanguageSpec(
        code="ta",
        display_name="Tamil",
        native_name="தமிழ்",
        welcome_message=(
            "கோஆப்பரேட்டிவ் கனெக்ட் AI-க்கு வரவேற்கிறோம். கூட்டுறவு சங்க பதிவு, கூட்டுறவு சட்டங்கள், "
            "அரசு திட்டங்கள், PMFBY பயிர் காப்பீடு, நிதி அறிவு அல்லது புகார் நடைமுறைகள் பற்றி கேளுங்கள்."
        ),
        placeholder="தமிழில் உங்கள் கேள்வியை தட்டச்சு செய்யுங்கள் (அனுப்ப Enter அழுத்தவும்)...",
        suggested_questions=(
            "கூட்டுறவு சங்கம் என்றால் என்ன?",
            "கூட்டுறவு சங்கத்தை எப்படி பதிவு செய்வது?",
            "விவசாயிகளுக்கான அரசு திட்டங்கள் என்ன?",
            "PMFBY பயிர் காப்பீட்டின் நன்மைகள் என்ன?",
        ),
        response_instruction=(
            "Respond clearly in natural, simple Tamil (தமிழ் script). Avoid unnecessary language mixing, "
            "while keeping official legal or scheme names in English in parentheses where helpful. "
            "Do not claim perfect translation accuracy."
        ),
    ),
    "kn": LanguageSpec(
        code="kn",
        display_name="Kannada",
        native_name="ಕನ್ನಡ",
        welcome_message=(
            "ಕೋಆಪರೇಟಿವ್ ಕನೆಕ್ಟ್ AI ಗೆ ಸ್ವಾಗತ. ಸಹಕಾರ ಸಂಘಗಳ ನೋಂದಣಿ, ಸಹಕಾರ ಕಾನೂನುಗಳು, "
            "ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು, PMFBY ಬೆಳೆ ವಿಮೆ, ಆರ್ಥಿಕ ಸಾಕ್ಷರತೆ ಅಥವಾ ದೂರು ಪ್ರಕ್ರಿಯೆಗಳ ಬಗ್ಗೆ ಕೇಳಿ."
        ),
        placeholder="ಕನ್ನಡದಲ್ಲಿ ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಟೈಪ್ ಮಾಡಿ (ಕಳುಹಿಸಲು Enter ಒತ್ತಿರಿ)...",
        suggested_questions=(
            "ಸಹಕಾರ ಸಂಘ ಎಂದರೇನು?",
            "ಸಹಕಾರ ಸಂಘವನ್ನು ಹೇಗೆ ನೋಂದಾಯಿಸುವುದು?",
            "ರೈತರಿಗೆ ಲಭ್ಯವಿರುವ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಯಾವುವು?",
            "PMFBY ಬೆಳೆ ವಿಮೆಯ ಪ್ರಯೋಜನಗಳನ್ನು ವಿವರಿಸಿ.",
        ),
        response_instruction=(
            "Respond clearly in natural, simple Kannada (ಕನ್ನಡ script). Avoid unnecessary language mixing, "
            "while keeping official legal or scheme terms in English in parentheses where helpful. "
            "Do not claim perfect translation accuracy."
        ),
    ),
    "ml": LanguageSpec(
        code="ml",
        display_name="Malayalam",
        native_name="മലയാളം",
        welcome_message=(
            "കോഓപ്പറേറ്റീവ് കണക്റ്റ് AI-ലേക്ക് സ്വാഗതം. സഹകരണ സംഘം രജിസ്ട്രേഷൻ, സഹകരണ നിയമങ്ങൾ, "
            "സർക്കാർ പദ്ധതികൾ, PMFBY വിള ഇൻഷുറൻസ്, സാമ്പത്തിക സാക്ഷരത, പരാതി പരിഹാരം എന്നിവയെക്കുറിച്ച് ചോദിക്കാം."
        ),
        placeholder="മലയാളത്തിൽ നിങ്ങളുടെ ചോദ്യം ടൈപ്പ് ചെയ്യുക (അയയ്ക്കാൻ Enter അമർത്തുക)...",
        suggested_questions=(
            "സഹകരണ സംഘം എന്നാൽ എന്താണ്?",
            "സഹകരണ സംഘം എങ്ങനെ രജിസ്റ്റർ ചെയ്യാം?",
            "കർഷകർക്കുള്ള സർക്കാർ പദ്ധതികൾ എന്തൊക്കെയാണ്?",
            "PMFBY വിള ഇൻഷുറൻസ് ആനുകൂല്യങ്ങൾ വിശദീകരിക്കുക.",
        ),
        response_instruction=(
            "Respond clearly in natural, simple Malayalam (മലയാളം script). Avoid unnecessary language mixing, "
            "while keeping official legal or scheme terms in English in parentheses where helpful. "
            "Do not claim perfect translation accuracy."
        ),
    ),
}

SUPPORTED_LANGUAGE_CODES: tuple[str, ...] = ("en", "te", "hi", "ta", "kn", "ml")

LANGUAGE_ALIASES: dict[str, str] = {
    "auto": "auto",
    "automatic": "auto",
    "en": "en",
    "english": "en",
    "te": "te",
    "telugu": "te",
    "తెలుగు": "te",
    "hi": "hi",
    "hindi": "hi",
    "हिन्दी": "hi",
    "ta": "ta",
    "tamil": "ta",
    "தமிழ்": "ta",
    "kn": "kn",
    "kannada": "kn",
    "ಕನ್ನಡ": "kn",
    "ml": "ml",
    "malayalam": "ml",
    "മലയാളം": "ml",
}
