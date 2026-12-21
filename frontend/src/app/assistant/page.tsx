"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Bot,
  Info,
  Mic,
  MicOff,
  PhoneCall,
  Send,
  ShieldAlert,
  Trash2,
  User,
  Volume2,
  VolumeX,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import type { Facility, Language } from "@/types/sehat";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
const CHAT_STORAGE_KEY = "sehat_orbit_assistant_history_v1";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  language: Language;
  safetyStatus?: "safe" | "emergency" | "restricted";
  mode?: "live_llm" | "demo" | "demo_fallback" | "safety_guard";
  disclaimer?: string;
  suggestedFacilities?: Facility[];
  referencedSchemes?: string[];
  emergencyNumbers?: string[];
  followUpQuestions?: string[];
  recommendedSpecialty?: string | null;
}

const SUGGESTED_PROMPTS: Record<Language, string[]> = {
  en: [
    "Which government schemes can help with hospital costs?",
    "How do rural-to-urban referrals work?",
    "What is the estimated cost of Normal Delivery in Bhopal?",
    "Find nearby clinics or PHCs for a fever checkup",
  ],
  hi: [
    "अस्पताल के खर्च में कौन सी सरकारी योजनाएं मदद कर सकती हैं?",
    "ग्रामीण से शहरी अस्पताल रेफरल कैसे काम करता है?",
    "भोपाल में सामान्य प्रसव का अनुमानित खर्च क्या है?",
    "सामान्य बुखार की जांच के लिए नजदीकी केंद्र बताएं",
  ],
  hinglish: [
    "Hospital ke kharch mein kaunsi govt schemes madad kar sakti hain?",
    "Rural se urban hospital referral kaise hota hai?",
    "Bhopal mein Normal Delivery ka estimated cost kya hai?",
    "Bukhar ke checkup ke liye nazdeeki PHC ya clinic batayein",
  ],
};

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export default function AssistantPage() {
  const { profile, backendHealth, isHydrated, uiLanguage } = useApp();
  const isHi = uiLanguage === "hi";

  const [language, setLanguage] = useState<Language>("en");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Voice states
  const [sttSupported, setSttSupported] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isHydrated) return;
    if (profile.preferredLanguage) setLanguage(profile.preferredLanguage);
    try {
      const saved = localStorage.getItem(CHAT_STORAGE_KEY);
      if (saved) setMessages(JSON.parse(saved) as ChatMessage[]);
    } catch {
      // ignore storage errors
    }
  }, [isHydrated, profile.preferredLanguage]);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    setSttSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
    setTtsSupported(
      typeof window !== "undefined" && "speechSynthesis" in window
    );
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // ignore
    }
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isHydrated]);

  const stopSpeaking = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  };

  const speakText = (msgId: string, text: string, lang: Language) => {
    if (!ttsSupported) {
      setVoiceNotice("Text-to-speech is not supported in this browser.");
      return;
    }
    stopSpeaking();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === "hi" ? "hi-IN" : "en-IN";
    utterance.rate = 0.96;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(msgId);
    window.speechSynthesis.speak(utterance);
  };

  const toggleMicrophone = () => {
    setVoiceNotice(null);
    if (!sttSupported) {
      setVoiceNotice(
        "Voice input is unavailable in this browser. Please type your question below."
      );
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    try {
      const rec = new SpeechRec();
      rec.lang = language === "hi" ? "hi-IN" : "en-IN";
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || "";
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };

      rec.onerror = (event) => {
        setListening(false);
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setVoiceNotice(
            "Microphone permission was denied. Please allow mic access or type your message."
          );
        } else if (event.error === "no-speech") {
          setVoiceNotice("No speech detected. Please try speaking again.");
        } else {
          setVoiceNotice(`Voice input error (${event.error}). You can type instead.`);
        }
      };

      rec.onend = () => setListening(false);

      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      setVoiceNotice("Could not start microphone. Please type your message.");
    }
  };

  const sendMessage = async (textToSend?: string) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || typing) return;

    setError(null);
    if (!textToSend) setInput("");

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
      language,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setTyping(true);

    try {
      const res = await fetch(`${API_BASE}/assistant/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          language,
          area_type: profile.areaType || "rural",
          district: profile.district || "Bhopal",
          state: profile.state || "Madhya Pradesh",
          history: nextHistory.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: data.reply,
        language: data.language,
        safetyStatus: data.safety_status,
        mode: data.mode,
        disclaimer: data.disclaimer,
        suggestedFacilities: data.suggested_facilities,
        referencedSchemes: data.referenced_schemes,
        emergencyNumbers: data.emergency_numbers,
        followUpQuestions: data.follow_up_questions,
        recommendedSpecialty: data.recommended_specialty,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setError(
        "Unable to reach the Sehat Orbit AI Assistant API. Please ensure FastAPI is running on port 8000."
      );
    } finally {
      setTyping(false);
    }
  };

  const clearChat = () => {
    stopSpeaking();
    setMessages([]);
    localStorage.removeItem(CHAT_STORAGE_KEY);
    setError(null);
  };

  const isDemoProvider =
    !backendHealth || backendHealth.llm_provider === "mock";

  return (
    <AppShell>
      <div className="mx-auto flex max-w-4xl flex-col gap-4">
        {/* Top Header */}
        <div className="flex flex-col justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
                <Bot className="h-3.5 w-3.5" />
                Sehat Orbit AI Sahayak
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  isDemoProvider
                    ? "bg-amber-100 text-amber-800"
                    : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {isDemoProvider
                  ? "Demo Mode (Safe Predefined Responses)"
                  : `Live AI (${backendHealth?.llm_provider})`}
              </span>
            </div>
            <h1 className="mt-2 text-xl font-extrabold text-slate-900 sm:text-2xl">
              {isHi
                ? "बहुभाषी स्वास्थ्य मार्गदर्शन सहायक"
                : "Multilingual Healthcare Navigation Assistant"}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              aria-label="Select assistant language"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 focus:border-teal-600 focus:outline-none"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी (Hindi)</option>
              <option value="hinglish">Hinglish</option>
            </select>

            <a
              href="tel:108"
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-700"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              Emergency 108
            </a>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={clearChat}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Safety & Demo Notice */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-950">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <span>
            <strong>
              {isHi ? "चिकित्सा सुरक्षा सूचना:" : "Medical Safety Notice:"}
            </strong>{" "}
            {isHi
              ? "यह सहायक केवल सामान्य स्वास्थ्य मार्गदर्शन, योजना और खर्च की जानकारी देता है। यह बीमारी की पहचान या दवा नहीं बताता।"
              : "This assistant provides general health navigation, scheme, and cost guidance only. It does not diagnose conditions or prescribe medicines."}{" "}
            {!sttSupported &&
              (isHi
                ? "इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है; टेक्स्ट इनपुट सामान्य रूप से काम करता है।"
                : "Voice input is unavailable in this browser; text input works normally.")}
          </span>
        </div>

        {voiceNotice && (
          <div
            role="status"
            className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700"
          >
            {voiceNotice}
          </div>
        )}

        {/* Chat Area */}
        <div className="flex min-h-[380px] flex-col justify-between rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="space-y-4 overflow-y-auto pr-1">
            {messages.length === 0 ? (
              <div className="space-y-5 py-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                  <Bot className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Ask in Hindi, English, or Hinglish
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Tap a suggested question below or use the microphone button.
                  </p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {SUGGESTED_PROMPTS[language].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 text-left text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50/40"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {msg.role === "assistant" && (
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                        msg.safetyStatus === "emergency"
                          ? "bg-rose-100 text-rose-700"
                          : "bg-teal-50 text-teal-700"
                      }`}
                    >
                      {msg.safetyStatus === "emergency" ? (
                        <ShieldAlert className="h-4 w-4" />
                      ) : (
                        <Bot className="h-4 w-4" />
                      )}
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] space-y-2 rounded-2xl px-4 py-3 text-sm ${
                      msg.role === "user"
                        ? "bg-teal-700 text-white"
                        : msg.safetyStatus === "emergency"
                          ? "border border-rose-200 bg-rose-50 text-rose-950"
                          : msg.safetyStatus === "restricted"
                            ? "border border-amber-200 bg-amber-50 text-slate-900"
                            : "border border-slate-200 bg-slate-50 text-slate-900"
                    }`}
                  >
                    {msg.role === "assistant" && (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        <span>
                          {msg.safetyStatus === "emergency"
                            ? "Emergency Priority"
                            : msg.mode === "live_llm"
                              ? "Live AI"
                              : msg.mode === "demo_fallback"
                                ? "Demo Fallback"
                                : msg.mode === "safety_guard"
                                  ? "Safety Guard"
                                  : "Demo Mode"}
                        </span>

                        {ttsSupported && (
                          <button
                            type="button"
                            onClick={() =>
                              speakingId === msg.id
                                ? stopSpeaking()
                                : speakText(msg.id, msg.content, msg.language)
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 text-[10px] font-bold text-teal-700 ring-1 ring-slate-200 hover:bg-teal-50"
                          >
                            {speakingId === msg.id ? (
                              <>
                                <VolumeX className="h-3 w-3" /> Stop
                              </>
                            ) : (
                              <>
                                <Volume2 className="h-3 w-3" /> Listen
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    )}

                    <p className="whitespace-pre-line text-xs leading-relaxed sm:text-sm">
                      {msg.content}
                    </p>

                    {msg.emergencyNumbers && msg.emergencyNumbers.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {msg.emergencyNumbers.map((num) => (
                          <a
                            key={num}
                            href={`tel:${num}`}
                            className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white"
                          >
                            <PhoneCall className="h-3.5 w-3.5" />
                            Call {num}
                          </a>
                        ))}
                      </div>
                    )}

                    {msg.suggestedFacilities &&
                      msg.suggestedFacilities.length > 0 && (
                        <div className="space-y-1 border-t border-slate-200/70 pt-2">
                          <div className="text-[10px] font-bold uppercase text-slate-500">
                            Related Facilities (Demo Data)
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {msg.suggestedFacilities.map((fac) => (
                              <Link
                                key={fac.id}
                                href={`/discover/${fac.id}`}
                                className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-teal-800 ring-1 ring-slate-200 hover:bg-teal-50"
                              >
                                {fac.name}
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}

                    {msg.followUpQuestions && msg.followUpQuestions.length > 0 && (
                      <div className="space-y-1.5 border-t border-slate-200/70 pt-2">
                        <div className="text-[10px] font-bold uppercase text-slate-500">
                          {msg.recommendedSpecialty
                            ? `Suggested Specialty: ${msg.recommendedSpecialty}`
                            : "Follow-up Questions"}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.followUpQuestions.map((fq) => (
                            <button
                              key={fq}
                              type="button"
                              onClick={() => sendMessage(fq)}
                              className="rounded-lg bg-teal-50 px-2.5 py-1 text-left text-[11px] font-semibold text-teal-800 ring-1 ring-teal-200 hover:bg-teal-100"
                            >
                              {fq}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {msg.disclaimer && (
                      <p className="border-t border-slate-200/60 pt-1.5 text-[10px] text-slate-500">
                        {msg.disclaimer}
                      </p>
                    )}
                  </div>

                  {msg.role === "user" && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-700">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              ))
            )}

            {typing && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Bot className="h-4 w-4 text-teal-700" />
                <span>Sehat Orbit Assistant is typing...</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700"
              >
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4"
          >
            <button
              type="button"
              onClick={toggleMicrophone}
              title={
                sttSupported
                  ? "Speak your question"
                  : "Voice input not supported in this browser"
              }
              aria-label="Toggle microphone input"
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-all ${
                listening
                  ? "border-rose-500 bg-rose-50 text-rose-600"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {listening ? (
                <MicOff className="h-4 w-4" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                language === "hi"
                  ? "अपना स्वास्थ्य संबंधी प्रश्न लिखें या बोलें..."
                  : language === "hinglish"
                    ? "Apna health question likhein ya bolein..."
                    : "Ask about facilities, schemes, referrals, or costs..."
              }
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />

            <button
              type="submit"
              disabled={!input.trim() || typing}
              aria-label="Send message"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
