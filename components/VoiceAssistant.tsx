"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/hooks/useLanguage";
import { useToast } from "@/hooks/useToast";
import type { AppLanguage } from "@/lib/i18n";

interface VoiceResultItem {
  kind: "listing" | "property";
  id: string;
  title: string;
  subtitle: string;
  priceText: string;
  location: string;
  href: string;
  verified?: boolean;
  capacity?: number;
}

interface TranscriptTurn {
  id: string;
  sender: "user" | "assistant";
  text: string;
  results?: VoiceResultItem[];
  navigateTo?: string | null;
}

const SPEECH_LANG: Record<AppLanguage, string> = {
  en: "en-IN",
  te: "te-IN",
  hi: "hi-IN",
};

const QUICK_PROMPTS: Record<AppLanguage, string[]> = {
  en: [
    "Find a farmhouse for 20 people near Hyderabad",
    "Show agricultural farm lands",
    "Open Properties & Spaces",
    "Book a party speaker",
  ],
  te: [
    "హైదరాబాద్ దగ్గర ఫామ్‌హౌస్ చూపించు",
    "పొలం భూములు చూపించు",
    "ఫంక్షన్ హాల్ చూపించు",
  ],
  hi: [
    "हैदराबाद के पास फार्महाउस दिखाओ",
    "शादी के लिए फंक्शन हॉल दिखाओ",
    "फ्लैट या रूम शेयरिंग दिखाओ",
  ],
};

export function VoiceAssistant() {
  const router = useRouter();
  const { language, setLanguage } = useLanguage();
  const { showToast } = useToast();

  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [lastSpokenText, setLastSpokenText] = useState("");
  const [textInput, setTextInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [transcript, setTranscript] = useState<TranscriptTurn[]>([
    {
      id: "welcome",
      sender: "assistant",
      text: "Namaste! Ask me by voice or text in English, తెలుగు, or हिन्दी — e.g. \"Find a farmhouse for 20 people near Hyderabad\".",
    },
  ]);

  const recognitionRef = useRef<{
    stop: () => void;
    start: () => void;
  } | null>(null);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }, []);

  const speakText = useCallback(
    (text: string, langCode: AppLanguage = language) => {
      if (muted || typeof window === "undefined" || !("speechSynthesis" in window))
        return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = SPEECH_LANG[langCode];
      utter.rate = 1;
      utter.onstart = () => setSpeaking(true);
      utter.onend = () => setSpeaking(false);
      utter.onerror = () => setSpeaking(false);
      setLastSpokenText(text);
      window.speechSynthesis.speak(utter);
    },
    [language, muted]
  );

  const runVoiceQuery = useCallback(
    async (rawText: string) => {
      const cleaned = rawText.trim();
      if (!cleaned) return;

      setTranscript((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, sender: "user", text: cleaned },
      ]);
      setLoading(true);

      try {
        const res = await fetch("/api/voice-assistant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: cleaned, language }),
        });
        const data = await res.json();

        const reply =
          data.reply || "Here is what I found on Rent tree.";
        setTranscript((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            sender: "assistant",
            text: reply,
            results: data.results || [],
            navigateTo: data.navigateTo || null,
          },
        ]);

        speakText(data.spokenText || reply, language);

        if (data.navigateTo) {
          router.push(data.navigateTo);
        }
      } catch {
        setTranscript((prev) => [
          ...prev,
          {
            id: `a-err-${Date.now()}`,
            sender: "assistant",
            text: "Sorry, I had trouble searching just now. Please try again.",
          },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [language, router, speakText]
  );

  const startListening = useCallback(() => {
    if (typeof window === "undefined") return;
    const SpeechRec =
      (
        window as unknown as {
          SpeechRecognition?: new () => {
            lang: string;
            interimResults: boolean;
            maxAlternatives: number;
            onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
            onerror: (() => void) | null;
            onend: (() => void) | null;
            start: () => void;
            stop: () => void;
          };
          webkitSpeechRecognition?: new () => {
            lang: string;
            interimResults: boolean;
            maxAlternatives: number;
            onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
            onerror: (() => void) | null;
            onend: (() => void) | null;
            start: () => void;
            stop: () => void;
          };
        }
      ).SpeechRecognition ||
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => {
            lang: string;
            interimResults: boolean;
            maxAlternatives: number;
            onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
            onerror: (() => void) | null;
            onend: (() => void) | null;
            start: () => void;
            stop: () => void;
          };
        }
      ).webkitSpeechRecognition;

    if (!SpeechRec) {
      showToast(
        "Voice mic isn't supported in this browser — type your question below!",
        "info"
      );
      return;
    }

    stopSpeaking();
    const recognition = new SpeechRec();
    recognition.lang = SPEECH_LANG[language];
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript;
      if (spoken) {
        void runVoiceQuery(spoken);
      }
    };
    recognition.onerror = () => {
      setListening(false);
      showToast("Couldn't hear clearly. Try again or type below.", "info");
    };
    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  }, [language, runVoiceQuery, showToast, stopSpeaking]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setListening(false);
  }, []);

  // Allow main search bar mic button to trigger Voice Assistant
  useEffect(() => {
    const handler = (ev: Event) => {
      const detail = (ev as CustomEvent<{ query?: string; autoListen?: boolean }>).detail;
      setOpen(true);
      if (detail?.query) {
        void runVoiceQuery(detail.query);
      } else if (detail?.autoListen) {
        setTimeout(() => startListening(), 150);
      }
    };
    window.addEventListener("nearnest-open-voice", handler);
    return () => window.removeEventListener("nearnest-open-voice", handler);
  }, [runVoiceQuery, startListening]);

  return (
    <>
      {/* Floating Microphone Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open AI Voice Assistant"
        className="fixed bottom-20 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#F48FB1] bg-[#8B1E3F] text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#6E1631] md:bottom-6 md:right-6 cursor-pointer pressable"
      >
        {open ? <X className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
      </button>

      {/* Assistant Panel */}
      {open && (
        <div
          role="dialog"
          aria-label="AI Voice Assistant"
          className="fixed bottom-36 right-3 z-50 flex max-h-[75vh] w-[calc(100vw-1.5rem)] max-w-md flex-col overflow-hidden rounded-3xl border border-[#F48FB1]/50 bg-white shadow-2xl md:bottom-24 md:right-6 animate-fade-up"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 bg-[#8B1E3F] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F48FB1] text-[#8B1E3F]">
                <Mic className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-bold leading-tight">
                  Rent tree AI Voice
                </p>
                <p className="text-[11px] text-[#FFE6EE]">
                  Search · Navigate · Book by voice
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  if (!muted) stopSpeaking();
                  setMuted((m) => !m);
                }}
                title={muted ? "Unmute voice output" : "Mute voice output"}
                aria-label={muted ? "Unmute" : "Mute"}
                className="rounded-xl p-1.5 text-[#FFE6EE] hover:bg-white/15 cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>

              {speaking && (
                <button
                  type="button"
                  onClick={stopSpeaking}
                  title="Stop speaking"
                  aria-label="Stop speaking"
                  className="rounded-xl p-1.5 text-[#F48FB1] hover:bg-white/15 cursor-pointer"
                >
                  <Square className="h-4 w-4 fill-current" />
                </button>
              )}

              {lastSpokenText && !speaking && (
                <button
                  type="button"
                  onClick={() => speakText(lastSpokenText, language)}
                  title="Replay last answer"
                  aria-label="Replay"
                  className="rounded-xl p-1.5 text-[#FFE6EE] hover:bg-white/15 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close assistant"
                className="rounded-xl p-1.5 text-[#FFE6EE] hover:bg-white/15 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Language Switcher inside Assistant */}
          <div className="flex items-center justify-between border-b border-[#FFE6EE] bg-[#FFF8FA] px-4 py-2">
            <span className="text-[11px] font-semibold text-[#5C5558]">
              Voice Language:
            </span>
            <div className="flex gap-1">
              {(
                [
                  { id: "en", label: "English" },
                  { id: "te", label: "తెలుగు" },
                  { id: "hi", label: "हिन्दी" },
                ] as const
              ).map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setLanguage(l.id)}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer ${
                    language === l.id
                      ? "bg-[#8B1E3F] text-white"
                      : "bg-white text-[#5C5558] border border-[#F48FB1]/40"
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          {/* Transcript */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {transcript.map((turn) => (
              <div
                key={turn.id}
                className={`flex flex-col ${
                  turn.sender === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    turn.sender === "user"
                      ? "bg-[#8B1E3F] text-white"
                      : "bg-[#FFF8FA] text-[#2B2B2B] border border-[#F48FB1]/35"
                  }`}
                >
                  {turn.text}
                </div>

                {turn.results && turn.results.length > 0 && (
                  <div className="mt-2 w-full space-y-2">
                    {turn.results.map((item) => (
                      <div
                        key={`${item.kind}-${item.id}`}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-[#F48FB1]/35 bg-white p-2.5 shadow-2xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <p className="truncate text-xs font-bold text-[#2B2B2B]">
                              {item.title}
                            </p>
                            {item.verified && (
                              <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#8B1E3F]" />
                            )}
                          </div>
                          <p className="truncate text-[11px] text-[#5C5558]">
                            {item.subtitle} · {item.location} ·{" "}
                            <strong className="text-[#8B1E3F]">
                              {item.priceText}
                            </strong>
                          </p>
                        </div>
                        <Link
                          href={item.href}
                          onClick={() => setOpen(false)}
                          className="shrink-0 rounded-xl bg-[#FFE6EE] px-2.5 py-1.5 text-[11px] font-bold text-[#8B1E3F] hover:bg-[#F48FB1]/40"
                        >
                          Book / View
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <p className="text-xs font-medium text-[#8B1E3F]">
                Searching Rent tree listings &amp; properties...
              </p>
            )}
          </div>

          {/* Quick Example Prompts */}
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-[#FFE6EE] bg-[#FFF8FA] px-3 py-2">
            {QUICK_PROMPTS[language].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => void runVoiceQuery(sample)}
                className="shrink-0 rounded-full border border-[#F48FB1]/40 bg-white px-2.5 py-1 text-[11px] font-medium text-[#8B1E3F] hover:bg-[#FFE6EE] cursor-pointer"
              >
                {sample}
              </button>
            ))}
          </div>

          {/* Input + Mic Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!textInput.trim()) return;
              const q = textInput;
              setTextInput("");
              void runVoiceQuery(q);
            }}
            className="flex items-center gap-2 border-t border-[#FFE6EE] bg-white p-3"
          >
            <Button
              type="button"
              size="icon"
              variant={listening ? "destructive" : "soft"}
              onClick={listening ? stopListening : startListening}
              aria-label={listening ? "Stop listening" : "Start voice input"}
              className="shrink-0"
            >
              {listening ? (
                <MicOff className="h-4 w-4 animate-pulse" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </Button>
            <Input
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={
                listening ? "Listening..." : "Ask or type a command..."
              }
              className="h-10 text-xs"
            />
            <Button type="submit" size="icon" disabled={loading || !textInput.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      )}
    </>
  );
}
