/**
 * Centralized multilingual configuration for Cooperative Connect.
 * Includes Automatic detection plus the six supported languages with speech locale mappings.
 */

export const LANGUAGE_OPTIONS = [
  {
    code: "auto",
    displayName: "Automatic",
    nativeName: "Auto-Detect",
    label: "Auto-Detect",
    speechRecognitionLang: "en-IN",
    speechSynthesisLang: "en-IN",
    welcomeMessage:
      "Welcome to Cooperative Connect AI (Auto-Detect Mode). Ask your question in English, తెలుగు, हिन्दी, தமிழ், ಕನ್ನಡ, or മലയാളം — including mixed-language questions — and the assistant will detect your language automatically.",
    placeholder:
      "Ask in any supported language (English, తెలుగు, हिन्दी, தமிழ், ಕನ್ನಡ, മലയാളം)...",
    suggestedQuestions: [
      "What is a cooperative society?",
      "సహకార సంఘం registration ఎలా చేయాలి?",
      "PMFBY योजना क्या है?",
      "கூட்டுறவு சங்கம் என்றால் என்ன?",
    ],
    responseInstruction:
      "Automatically detect the user's language from their message and maintain conversation language continuity unless changed.",
  },
  {
    code: "en",
    displayName: "English",
    nativeName: "English",
    label: "English",
    speechRecognitionLang: "en-IN",
    speechSynthesisLang: "en-IN",
    welcomeMessage:
      "Welcome to Cooperative Connect AI. Ask any question about cooperative society registration, cooperative laws, government schemes, PMFBY crop insurance, financial literacy, or grievance procedures.",
    placeholder: "Ask in English (Enter to send, Shift+Enter for new line)...",
    suggestedQuestions: [
      "What is a cooperative society?",
      "How can I register a cooperative society?",
      "Explain PMFBY benefits.",
      "How do I file a grievance?",
    ],
    responseInstruction:
      "Respond clearly in natural, simple English while keeping legal and government scheme facts accurate.",
  },
  {
    code: "te",
    displayName: "Telugu",
    nativeName: "తెలుగు",
    label: "తెలుగు",
    speechRecognitionLang: "te-IN",
    speechSynthesisLang: "te-IN",
    welcomeMessage:
      "కోఆపరేటివ్ కనెక్ట్ AIకి స్వాగతం. సహకార సంఘాల నమోదు, సహకార చట్టాలు, ప్రభుత్వ పథకాలు, PMFBY పంట బీమా, ఆర్థిక అవగాహన లేదా ఫిర్యాదు విధానాలపై మీ ప్రశ్నలను అడగండి.",
    placeholder: "తెలుగులో మీ ప్రశ్నను టైప్ చేయండి (పంపడానికి Enter నొక్కండి)...",
    suggestedQuestions: [
      "సహకార సంఘం అంటే ఏమిటి?",
      "సహకార సంఘం registration ఎలా చేయాలి?",
      "రైతులకు అందుబాటులో ఉన్న ప్రభుత్వ పథకాలు ఏమిటి?",
      "PMFBY పంట బీమా ప్రయోజనాలు వివరించండి.",
    ],
    responseInstruction:
      "Respond in clear, natural Telugu (తెలుగు) with standard English legal or scheme terms in parentheses when helpful.",
  },
  {
    code: "hi",
    displayName: "Hindi",
    nativeName: "हिन्दी",
    label: "हिन्दी",
    speechRecognitionLang: "hi-IN",
    speechSynthesisLang: "hi-IN",
    welcomeMessage:
      "कोऑपरेटिव कनेक्ट AI में आपका स्वागत है। सहकारी समिति पंजीकरण, सहकारी कानून, सरकारी योजनाओं, PMFBY फसल बीमा, वित्तीय साक्षरता या शिकायत प्रक्रिया के बारे में पूछें।",
    placeholder: "हिन्दी में अपना प्रश्न लिखें (भेजने के लिए Enter दबाएं)...",
    suggestedQuestions: [
      "सहकारी समिति क्या है?",
      "सहकारी समिति का पंजीकरण कैसे करें?",
      "PMFBY योजना क्या है?",
      "शिकायत कैसे दर्ज करें?",
    ],
    responseInstruction:
      "Respond in clear, simple Hindi (हिन्दी) with official legal or scheme terms in parentheses when useful.",
  },
  {
    code: "ta",
    displayName: "Tamil",
    nativeName: "தமிழ்",
    label: "தமிழ்",
    speechRecognitionLang: "ta-IN",
    speechSynthesisLang: "ta-IN",
    welcomeMessage:
      "கோஆப்பரேட்டிவ் கனெக்ட் AI-க்கு வரவேற்கிறோம். கூட்டுறவு சங்க பதிவு, கூட்டுறவு சட்டங்கள், அரசு திட்டங்கள், PMFBY பயிர் காப்பீடு, நிதி அறிவு அல்லது புகார் நடைமுறைகள் பற்றி கேளுங்கள்.",
    placeholder:
      "தமிழில் உங்கள் கேள்வியை தட்டச்சு செய்யுங்கள் (அனுப்ப Enter அழுத்தவும்)...",
    suggestedQuestions: [
      "கூட்டுறவு சங்கம் என்றால் என்ன?",
      "கூட்டுறவு சங்கத்தை எப்படி பதிவு செய்வது?",
      "விவசாயிகளுக்கான அரசு திட்டங்கள் என்ன?",
      "PMFBY பயிர் காப்பீட்டின் நன்மைகள் என்ன?",
    ],
    responseInstruction:
      "Respond in clear, simple Tamil (தமிழ்) while preserving technical legal terms accurately.",
  },
  {
    code: "kn",
    displayName: "Kannada",
    nativeName: "ಕನ್ನಡ",
    label: "ಕನ್ನಡ",
    speechRecognitionLang: "kn-IN",
    speechSynthesisLang: "kn-IN",
    welcomeMessage:
      "ಕೋಆಪರೇಟಿವ್ ಕನೆಕ್ಟ್ AI ಗೆ ಸ್ವಾಗತ. ಸಹಕಾರ ಸಂಘಗಳ ನೋಂದಣಿ, ಸಹಕಾರ ಕಾನೂನುಗಳು, ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು, PMFBY ಬೆಳೆ ವಿಮೆ, ಆರ್ಥಿಕ ಸಾಕ್ಷರತೆ ಅಥವಾ ದೂರು ಪ್ರಕ್ರಿಯೆಗಳ ಬಗ್ಗೆ ಕೇಳಿ.",
    placeholder: "ಕನ್ನಡದಲ್ಲಿ ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಟೈಪ್ ಮಾಡಿ (ಕಳುಹಿಸಲು Enter ಒತ್ತಿರಿ)...",
    suggestedQuestions: [
      "ಸಹಕಾರ ಸಂಘ ಎಂದರೇನು?",
      "Cooperative society ಎಂದರೇನು?",
      "ರೈತರಿಗೆ ಲಭ್ಯವಿರುವ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಯಾವುವು?",
      "PMFBY ಬೆಳೆ ವಿಮೆಯ ಪ್ರಯೋಜನಗಳನ್ನು ವಿವರಿಸಿ.",
    ],
    responseInstruction:
      "Respond in clear, simple Kannada (ಕನ್ನಡ) while preserving technical legal terms accurately.",
  },
  {
    code: "ml",
    displayName: "Malayalam",
    nativeName: "മലയാളം",
    label: "മലയാളം",
    speechRecognitionLang: "ml-IN",
    speechSynthesisLang: "ml-IN",
    welcomeMessage:
      "കോഓപ്പറേറ്റീവ് കണക്റ്റ് AI-ലേക്ക് സ്വാഗതം. സഹകരണ സംഘം രജിസ്ട്രേഷൻ, സഹകരണ നിയമങ്ങൾ, സർക്കാർ പദ്ധതികൾ, PMFBY വിള ഇൻഷുറൻസ്, സാമ്പത്തിക സാക്ഷരത, പരാതി പരിഹാരം എന്നിവയെക്കുറിച്ച് ചോദിക്കാം.",
    placeholder: "മലയാളത്തിൽ നിങ്ങളുടെ ചോദ്യം ടൈപ്പ് ചെയ്യുക (അയയ്ക്കാൻ Enter അമർത്തുക)...",
    suggestedQuestions: [
      "സഹകരണ സംഘം എന്നാൽ എന്താണ്?",
      "സഹകരണ സംഘം എങ്ങനെ രജിസ്റ്റർ ചെയ്യാം?",
      "കർഷകർക്കുള്ള സർക്കാർ പദ്ധതികൾ എന്തൊക്കെയാണ്?",
      "PMFBY വിള ഇൻഷുറൻസ് ആനുകൂല്യങ്ങൾ വിശദീകരിക്കുക.",
    ],
    responseInstruction:
      "Respond in clear, simple Malayalam (മലയാളം) while preserving technical legal terms accurately.",
  },
];

export const VOICE_SUPPORTED_LANGUAGES = LANGUAGE_OPTIONS.filter(
  (lang) => lang.code !== "auto"
);

export function getLanguageOption(code) {
  return (
    LANGUAGE_OPTIONS.find((item) => item.code === code) || LANGUAGE_OPTIONS[0]
  );
}

export function getLanguageNativeName(code) {
  if (!code || code === "unknown") return "Uncertain";
  return getLanguageOption(code).nativeName;
}
