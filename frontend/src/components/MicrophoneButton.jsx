import { Mic, MicOff, Square } from "lucide-react";

/**
 * Accessible primary microphone trigger with recording ripple animation.
 */
export default function MicrophoneButton({
  isListening,
  isSupported,
  disabled = false,
  onStart,
  onStop,
}) {
  const handleClick = () => {
    if (!isSupported || disabled) return;
    if (isListening) {
      onStop();
    } else {
      onStart();
    }
  };

  return (
    <div className="relative inline-flex items-center justify-center">
      {isListening && (
        <>
          <span
            aria-hidden="true"
            className="absolute h-24 w-24 animate-ping rounded-full bg-rose-400/35"
          />
          <span
            aria-hidden="true"
            className="absolute h-20 w-20 animate-pulse rounded-full bg-rose-500/25"
          />
        </>
      )}

      <button
        type="button"
        onClick={handleClick}
        disabled={!isSupported || disabled}
        aria-pressed={isListening}
        aria-label={
          !isSupported
            ? "Microphone speech recognition unsupported in this browser"
            : isListening
              ? "Stop voice recording"
              : "Start voice recording"
        }
        className={`relative z-10 flex h-18 w-18 items-center justify-center rounded-full shadow-md transition focus:ring-4 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
          isListening
            ? "bg-rose-600 text-white hover:bg-rose-700 focus:ring-rose-300"
            : "bg-[#0F9D91] text-white hover:bg-[#0b7d73] focus:ring-[#0F9D91]/40"
        }`}
      >
        {!isSupported ? (
          <MicOff className="h-7 w-7" />
        ) : isListening ? (
          <Square className="h-6 w-6 fill-current" />
        ) : (
          <Mic className="h-7 w-7" />
        )}
      </button>
    </div>
  );
}
