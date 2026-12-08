import { useCallback, useEffect, useMemo, useState } from "react";
import { getLanguageOption, VOICE_SUPPORTED_LANGUAGES } from "../config/languages";
import { prepareSpeechText } from "../services/voiceService";

function matchVoiceForLang(voices, targetLocale) {
  if (!voices || voices.length === 0) return null;
  const normalizedTarget = targetLocale.toLowerCase().replace("_", "-");
  const baseLang = normalizedTarget.split("-")[0];

  return (
    voices.find((v) => v.lang.toLowerCase().replace("_", "-") === normalizedTarget) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(`${baseLang}-`)) ||
    voices.find((v) => v.lang.toLowerCase() === baseLang) ||
    null
  );
}

/**
 * Browser SpeechSynthesis Text-to-Speech hook with real device voice checks.
 */
export function useSpeechSynthesis() {
  const isSupported =
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    "SpeechSynthesisUtterance" in window;

  const [voices, setVoices] = useState([]);
  const [speakingId, setSpeakingId] = useState(null);
  const [status, setStatus] = useState("idle"); // "idle" | "speaking" | "paused"
  const [rate, setRate] = useState(1.0);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!isSupported) return undefined;

    const updateVoices = () => {
      const list = window.speechSynthesis.getVoices() || [];
      setVoices(list);
    };

    updateVoices();
    window.speechSynthesis.addEventListener("voiceschanged", updateVoices);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", updateVoices);
      window.speechSynthesis.cancel();
    };
  }, [isSupported]);

  const voiceAvailability = useMemo(() => {
    const map = {};
    for (const lang of VOICE_SUPPORTED_LANGUAGES) {
      const matched = matchVoiceForLang(voices, lang.speechSynthesisLang);
      map[lang.code] = {
        available: Boolean(matched),
        voiceName: matched?.name || null,
        voiceLang: matched?.lang || null,
      };
    }
    return map;
  }, [voices]);

  const stop = useCallback(() => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    setSpeakingId(null);
    setStatus("idle");
  }, [isSupported]);

  const pause = useCallback(() => {
    if (!isSupported || status !== "speaking") return;
    window.speechSynthesis.pause();
    setStatus("paused");
  }, [isSupported, status]);

  const resume = useCallback(() => {
    if (!isSupported || status !== "paused") return;
    window.speechSynthesis.resume();
    setStatus("speaking");
  }, [isSupported, status]);

  const speak = useCallback(
    ({ id, text, languageCode = "en", includeCitations = false, sources = [] }) => {
      if (!isSupported) {
        setNotice("Text-to-Speech (SpeechSynthesis) is not supported in this browser.");
        return;
      }

      const speechText = prepareSpeechText({ text, includeCitations, sources });
      if (!speechText) return;

      // Always stop any active speech before starting a new utterance
      window.speechSynthesis.cancel();
      setNotice("");

      const langConfig = getLanguageOption(
        languageCode === "auto" || languageCode === "unknown" ? "en" : languageCode
      );
      const targetLocale = langConfig.speechSynthesisLang;
      const matchedVoice = matchVoiceForLang(voices, targetLocale);

      if (!matchedVoice && voices.length > 0) {
        setNotice(
          `No dedicated ${langConfig.displayName} (${targetLocale}) voice is installed on this browser/device; playback may be unavailable or use a fallback voice.`
        );
      }

      try {
        const utterance = new window.SpeechSynthesisUtterance(speechText);
        utterance.lang = targetLocale;
        utterance.rate = rate;
        if (matchedVoice) {
          utterance.voice = matchedVoice;
        }

        utterance.onstart = () => {
          setSpeakingId(id);
          setStatus("speaking");
        };
        utterance.onpause = () => {
          setStatus("paused");
        };
        utterance.onresume = () => {
          setStatus("speaking");
        };
        utterance.onend = () => {
          setSpeakingId(null);
          setStatus("idle");
        };
        utterance.onerror = () => {
          setSpeakingId(null);
          setStatus("idle");
          setNotice(
            `Unable to play audio in ${langConfig.displayName} on this device.`
          );
        };

        setSpeakingId(id);
        setStatus("speaking");
        window.speechSynthesis.speak(utterance);
      } catch {
        setSpeakingId(null);
        setStatus("idle");
        setNotice("Speech synthesis failed to start.");
      }
    },
    [isSupported, rate, voices]
  );

  return {
    isSupported,
    voices,
    voiceAvailability,
    speakingId,
    status,
    rate,
    setRate,
    notice,
    clearNotice: () => setNotice(""),
    speak,
    pause,
    resume,
    stop,
  };
}
