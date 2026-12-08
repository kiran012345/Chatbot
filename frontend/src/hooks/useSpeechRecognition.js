import { useCallback, useEffect, useRef, useState } from "react";

function getSpeechRecognitionConstructor() {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function mapRecognitionError(errorCode) {
  switch (errorCode) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone permission was denied. Please allow microphone access in your browser settings or type your question below.";
    case "audio-capture":
      return "No microphone was detected on this device. You can still type your question below.";
    case "no-speech":
      return "No speech was detected. Please click the microphone and speak clearly.";
    case "network":
      return "Speech recognition requires an active network connection in this browser.";
    case "language-not-supported":
      return "This browser does not support speech recognition for the selected language.";
    case "aborted":
      return "";
    default:
      return "Speech recognition encountered an error. Please try again or use text input.";
  }
}

/**
 * Browser Web Speech API Speech-to-Text hook.
 * Only activates on explicit user interaction and cleans up on route navigation.
 */
export function useSpeechRecognition() {
  const RecognitionCtor = getSpeechRecognitionConstructor();
  const isSupported = Boolean(RecognitionCtor);

  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState("");

  const recognitionRef = useRef(null);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore if already stopped
      }
    }
    setIsListening(false);
    setInterimTranscript("");
  }, []);

  const startListening = useCallback(
    async ({ lang = "en-IN", onFinalTranscript, onInterimTranscript } = {}) => {
      if (!RecognitionCtor) {
        setError(
          "Speech recognition is not supported in this browser (try Chrome or Edge), or use the text input below."
        );
        return;
      }

      if (isListening) return;

      setError("");
      setInterimTranscript("");

      // Request microphone permission cleanly if getUserMedia is available
      if (navigator?.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          stream.getTracks().forEach((track) => track.stop());
        } catch {
          setError(
            "Microphone access was denied or unavailable. Please grant permission or use text input."
          );
          return;
        }
      }

      try {
        const recognition = new RecognitionCtor();
        recognition.lang = lang;
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
          setIsListening(true);
        };

        recognition.onresult = (event) => {
          let finalText = "";
          let interimText = "";

          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const result = event.results[i];
            const text = result[0]?.transcript || "";
            if (result.isFinal) {
              finalText += text;
            } else {
              interimText += text;
            }
          }

          setInterimTranscript(interimText.trim());
          if (interimText.trim() && onInterimTranscript) {
            onInterimTranscript(interimText.trim());
          }
          if (finalText.trim() && onFinalTranscript) {
            onFinalTranscript(finalText.trim());
          }
        };

        recognition.onerror = (event) => {
          const friendly = mapRecognitionError(event.error);
          if (friendly) setError(friendly);
          setIsListening(false);
          setInterimTranscript("");
        };

        recognition.onend = () => {
          setIsListening(false);
          setInterimTranscript("");
          recognitionRef.current = null;
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch {
        setError("Unable to start speech recognition. Please try again or use text input.");
        setIsListening(false);
      }
    },
    [RecognitionCtor, isListening]
  );

  const resetError = useCallback(() => setError(""), []);

  // Stop recognition immediately if user navigates away
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    interimTranscript,
    error,
    startListening,
    stopListening,
    resetError,
  };
}
