"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ExternalLink,
  FileText,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
  ArrowUpRight,
} from "lucide-react";
import AnimatedBotMascot from "@/components/shared/AnimatedBotMascot";
import ChatbotDonateCard from "@/components/shared/ChatbotDonateCard";
import ChatbotLoginTroubleshooterCard from "@/components/shared/ChatbotLoginTroubleshooterCard";
import ChatbotProjectCard, {
  ChatbotProjectCardData,
} from "@/components/shared/ChatbotProjectCard";
import {
  getBotSoundMuted,
  playBotSound,
  setBotSoundMuted,
  unlockBotAudio,
} from "@/lib/botSounds";
import {
  createSpeechRecognition,
  getVoiceReplyEnabled,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  setVoiceReplyEnabled,
  speakBotText,
  SpeechRecognitionLike,
  stopBotSpeech,
} from "@/lib/botVoice";

interface SuggestedLink {
  label: string;
  href: string;
}

interface AuditReportItem {
  id: string;
  title: string;
  type: string;
  file: string;
  date: string;
}

interface BoardMemberItem {
  id: string;
  name: string;
  designation: string;
  joiningDate?: string;
  image?: string;
  directory?: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  blocked?: boolean;
  reason?: string;
  richCard?:
    | "donate"
    | "loginTroubleshooter"
    | "auditReports"
    | "projectDetail"
    | "boardMembers";
  auditReports?: AuditReportItem[];
  projectCard?: ChatbotProjectCardData;
  boardMembers?: BoardMemberItem[];
  suggestedLinks?: SuggestedLink[];
}

function getMemberInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function renderFormattedMessage(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const QUICK_PROMPTS = [
  "What is BSPNWS?",
  "Tell me about your 8 projects",
  "Board of Directors",
  "Our Officers",
  "How can I become a volunteer?",
  "How do I apply for a scholarship?",
  "How can I donate?",
  "I have a login issue",
];

const INITIAL_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hello! I am the BSPNWS Public Assistant. Ask me about our nutrition mission, projects, volunteering, scholarships, programmes, or donations. Our Privacy Filter keeps your personal and sensitive data protected.",
};

export default function WebsiteChatbot() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [isLoading, setIsLoading] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceReplyOn, setVoiceReplyOn] = useState(true);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const isHome = pathname === "/";
  const isVolunteerDashboard =
    Boolean(pathname?.startsWith("/volunteers")) &&
    !pathname?.startsWith("/volunteers/become") &&
    !pathname?.startsWith("/volunteers/our");

  useEffect(() => {
    setIsMuted(getBotSoundMuted());
    setVoiceReplyOn(getVoiceReplyEnabled());
    return () => {
      recognitionRef.current?.abort();
      stopBotSpeech();
    };
  }, []);

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    setBotSoundMuted(next);
    if (next) {
      stopBotSpeech();
      setSpeakingMsgId(null);
    } else {
      unlockBotAudio();
      playBotSound("wave", true);
    }
  };

  const handleToggleVoiceReply = () => {
    const next = !voiceReplyOn;
    setVoiceReplyOn(next);
    setVoiceReplyEnabled(next);
    if (!next) {
      stopBotSpeech();
      setSpeakingMsgId(null);
    }
  };

  const speakReply = useCallback(
    (msgId: string, text: string) => {
      if (isMuted) return;
      speakBotText(text, {
        onStart: () => setSpeakingMsgId(msgId),
        onEnd: () =>
          setSpeakingMsgId((current) => (current === msgId ? null : current)),
      });
    },
    [isMuted]
  );

  const handleToggleChat = useCallback(() => {
    unlockBotAudio();
    setIsOpen((prev) => {
      const next = !prev;
      if (!next) {
        setIsExpanded(false);
        recognitionRef.current?.abort();
        recognitionRef.current = null;
        setIsListening(false);
        stopBotSpeech();
        setSpeakingMsgId(null);
      }
      playBotSound(next ? "chatOpen" : "chatClose", true);
      return next;
    });
  }, []);

  useEffect(() => {
    if (!isOpen || !isExpanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsExpanded(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isExpanded]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading, isOpen]);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => inputRef.current?.focus(), 120);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const sendMessage = async (
    textOverride?: string,
    options?: { fromVoice?: boolean }
  ) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || isLoading) return;

    setErrorText(null);
    stopBotSpeech();
    setSpeakingMsgId(null);
    unlockBotAudio();
    playBotSound("msgSend", true);
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!textOverride || options?.fromVoice) setInput("");
    setIsLoading(true);

    try {
      const [res] = await Promise.all([
        fetch("/api/chatbot", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: trimmed }),
        }),
        new Promise((resolve) => setTimeout(resolve, 280)),
      ]);

      const data = await res.json();

      if (!res.ok) {
        setErrorText(data?.error || "Unable to send message. Please try again.");
        return;
      }

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: "assistant",
        content:
          typeof data?.reply === "string" && data.reply.trim()
            ? data.reply
            : "Sorry, I could not generate a response right now.",
        blocked: Boolean(data?.blocked),
        reason: typeof data?.reason === "string" ? data.reason : undefined,
        richCard:
          data?.richCard === "donate" ||
          data?.richCard === "loginTroubleshooter" ||
          data?.richCard === "auditReports" ||
          data?.richCard === "projectDetail" ||
          data?.richCard === "boardMembers"
            ? data.richCard
            : undefined,
        auditReports: Array.isArray(data?.auditReports)
          ? data.auditReports
          : undefined,
        projectCard: data?.projectCard ?? undefined,
        boardMembers: Array.isArray(data?.boardMembers)
          ? data.boardMembers
          : undefined,
        suggestedLinks: Array.isArray(data?.suggestedLinks)
          ? data.suggestedLinks
          : undefined,
      };

      setMessages((prev) => [...prev, botMsg]);
      playBotSound(botMsg.blocked ? "privacyBlock" : "msgReceive");
      if (options?.fromVoice && voiceReplyOn && !isMuted) {
        speakReply(botMsg.id, botMsg.content);
      }
    } catch {
      setErrorText("Network error. Please check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage();
  };

  const handleReset = () => {
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    setIsListening(false);
    stopBotSpeech();
    setSpeakingMsgId(null);
    setMessages([INITIAL_MESSAGE]);
    setErrorText(null);
  };

  const handleToggleListening = () => {
    if (isLoading) return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    if (!isSpeechRecognitionSupported()) {
      setErrorText(
        "Voice input is not supported in this browser. Try Chrome or Edge, or type your question."
      );
      return;
    }

    const recognition = createSpeechRecognition();
    if (!recognition) {
      setErrorText("Unable to initialize microphone recognition.");
      return;
    }

    stopBotSpeech();
    setSpeakingMsgId(null);
    unlockBotAudio();
    setErrorText(null);

    let finalSpokenText = "";

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0]?.transcript || "";
        if (event.results[i].isFinal) {
          finalSpokenText += `${transcript} `;
        } else {
          interim += transcript;
        }
      }
      const preview = `${finalSpokenText}${interim}`.trim();
      if (preview) {
        setInput(preview);
      }
    };

    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        setErrorText(
          "Microphone permission denied. Please allow mic access in your browser."
        );
      } else if (event.error === "no-speech") {
        setErrorText("No speech detected. Tap the microphone and try again.");
      } else if (event.error !== "aborted") {
        setErrorText("Voice input error. Please try speaking again or type.");
      }
      setIsListening(false);
      recognitionRef.current = null;
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
      const cleaned = finalSpokenText.trim();
      if (cleaned) {
        void sendMessage(cleaned, { fromVoice: true });
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setIsListening(false);
      recognitionRef.current = null;
      setErrorText("Could not start microphone. Please try again.");
    }
  };

  return (
    <div className="bspnws-chatbot-root font-sans">
      {/* Backdrop when Expanded */}
      {isOpen && isExpanded && (
        <div
          onClick={() => setIsExpanded(false)}
          aria-hidden="true"
          className="fixed inset-0 z-[55] bg-slate-950/40 backdrop-blur-[2px] transition-opacity"
        />
      )}

      {/* Chat Window */}
      {isOpen && (
        <div
          className={`fixed ${
            isExpanded
              ? "inset-3 sm:inset-6 md:inset-8 lg:inset-y-8 lg:left-1/2 lg:-translate-x-1/2 lg:w-[min(860px,calc(100vw-4rem))] lg:h-[calc(100vh-4rem)] z-[60]"
              : `${
                  isVolunteerDashboard
                    ? "bottom-60 lg:bottom-44 max-h-[calc(100vh-16rem)] lg:max-h-[calc(100vh-11.5rem)]"
                    : "bottom-40 sm:bottom-44 max-h-[calc(100vh-11.5rem)]"
                } right-4 sm:right-6 z-40 w-[calc(100vw-2rem)] sm:w-[390px] h-[480px]`
          } bg-white dark:bg-[#0f172a] border border-gray-200 dark:border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fade-in transition-all duration-200`}
          role="dialog"
          aria-label="BSPNWS AI Chatbot"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-[#0f172a] via-[#132a24] to-[#064e3b] text-white px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-full bg-white/95 border border-emerald-300/60 flex items-center justify-center flex-shrink-0 overflow-hidden p-0.5 shadow-sm">
                <div
                  className={`relative w-full h-full ${
                    isLoading ? "animate-bot-dance" : ""
                  }`}
                >
                  <Image
                    src="/ngo-logo-badge.png"
                    alt="BSPNWS Society Logo"
                    fill
                    sizes="40px"
                    className="object-contain"
                  />
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-bold tracking-tight truncate">
                    BSPNWS Assistant
                  </h2>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold">
                    <ShieldCheck className="w-3 h-3" />
                    Private
                  </span>
                </div>
                <p className="text-[11px] text-emerald-100/85 truncate flex items-center gap-1.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isListening
                        ? "bg-rose-400 animate-ping"
                        : isLoading || speakingMsgId
                        ? "bg-emerald-300 animate-ping"
                        : "bg-emerald-400"
                    }`}
                  />
                  <span>
                    {isListening
                      ? "listening..."
                      : isLoading
                      ? "typing..."
                      : speakingMsgId
                      ? "speaking..."
                      : "Online"}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 flex-shrink-0">
              {isSpeechSynthesisSupported() && (
                <button
                  type="button"
                  onClick={handleToggleVoiceReply}
                  title={
                    voiceReplyOn
                      ? "Auto voice reply ON (click to turn off)"
                      : "Auto voice reply OFF (click to turn on)"
                  }
                  aria-label="Toggle auto voice reply"
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer border ${
                    voiceReplyOn && !isMuted
                      ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/30"
                      : "bg-white/5 border-white/10 text-white/60 hover:text-white"
                  }`}
                >
                  {voiceReplyOn && !isMuted ? "Voice ON" : "Voice OFF"}
                </button>
              )}
              <button
                type="button"
                onClick={handleToggleMute}
                title={isMuted ? "Unmute robot sound" : "Mute robot sound"}
                aria-label={isMuted ? "Unmute robot sound" : "Mute robot sound"}
                className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                title={isExpanded ? "Minimize chat size" : "Expand chat"}
                aria-label={isExpanded ? "Minimize chat size" : "Expand chat"}
                className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                {isExpanded ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={handleReset}
                title="Clear conversation"
                aria-label="Clear conversation"
                className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleToggleChat}
                title="Close chat"
                aria-label="Close chat"
                className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Privacy Notice Banner */}
          <div className="px-3.5 py-2 bg-emerald-50/80 dark:bg-emerald-950/30 border-b border-emerald-100 dark:border-emerald-900/40 flex items-center gap-2 text-[11px] text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              Do not enter phone, email, Aadhaar, bank, or patient details.
            </span>
          </div>

          {/* Messages List */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 bg-gray-50/70 dark:bg-[#0b1120]">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2 ${
                    isUser ? "justify-end" : "justify-start"
                  }`}
                >
                  {!isUser && (
                    <div className="w-7 h-7 rounded-full bg-white border border-emerald-200 dark:border-slate-700 flex-shrink-0 relative overflow-hidden p-0.5 shadow-xs">
                      <Image
                        src="/ngo-logo-badge.png"
                        alt="BSPNWS"
                        fill
                        sizes="28px"
                        className="object-contain"
                      />
                    </div>
                  )}

                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap shadow-sm ${
                      isUser
                        ? "bg-primary text-white rounded-br-sm"
                        : msg.blocked
                        ? "bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100 border border-amber-200 dark:border-amber-800/60 rounded-bl-sm"
                        : "bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 border border-gray-100 dark:border-slate-700 rounded-bl-sm"
                    }`}
                  >
                    {!isUser && msg.blocked && (
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-700 dark:text-amber-300 mb-1.5">
                        <ShieldAlert className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>Privacy Filter • Secure Workflow</span>
                      </div>
                    )}

                    {!isUser &&
                      msg.richCard === "projectDetail" &&
                      msg.projectCard && (
                        <div className="mb-2.5 pb-2 border-b border-gray-100 dark:border-slate-700 flex items-center gap-3">
                          <div
                            className={`${
                              isExpanded ? "w-16 h-16" : "w-14 h-14"
                            } rounded-full bg-white border-2 border-emerald-200 dark:border-emerald-700/60 shadow-sm flex-shrink-0 relative overflow-hidden p-0.5 transition-all`}
                          >
                            <Image
                              src={msg.projectCard.logo}
                              alt={`${msg.projectCard.name} Logo`}
                              fill
                              sizes="160px"
                              unoptimized
                              className="object-contain"
                            />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[9px] font-extrabold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 block">
                              BSPNWS Initiative
                            </span>
                            <h3 className="text-[13.5px] font-black text-gray-900 dark:text-white tracking-tight truncate">
                              {msg.projectCard.name}
                            </h3>
                          </div>
                        </div>
                      )}

                    <p>{renderFormattedMessage(msg.content)}</p>

                    {!isUser && msg.richCard === "donate" && (
                      <ChatbotDonateCard />
                    )}

                    {!isUser &&
                      msg.richCard === "projectDetail" &&
                      msg.projectCard && (
                        <ChatbotProjectCard
                          project={msg.projectCard}
                          onNavigate={() => setIsOpen(false)}
                        />
                      )}

                    {!isUser && msg.richCard === "loginTroubleshooter" && (
                      <ChatbotLoginTroubleshooterCard
                        onNavigate={() => setIsOpen(false)}
                      />
                    )}

                    {!isUser &&
                      msg.richCard === "boardMembers" &&
                      msg.boardMembers &&
                      msg.boardMembers.length > 0 && (
                        <div
                          className={`mt-2.5 grid gap-2 ${
                            isExpanded && msg.boardMembers.length > 1
                              ? "grid-cols-1 sm:grid-cols-2"
                              : "grid-cols-1"
                          }`}
                        >
                          {msg.boardMembers.map((member) => (
                            <div
                              key={member.id}
                              className="rounded-xl border border-emerald-200 dark:border-slate-700 bg-gray-50/90 dark:bg-slate-900/90 p-2.5 flex items-center gap-2.5 shadow-xs"
                            >
                              {member.image ? (
                                <img
                                  src={member.image}
                                  alt={member.name}
                                  className="w-10 h-10 rounded-full object-cover border border-emerald-300 dark:border-emerald-700 flex-shrink-0"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-xs font-extrabold flex-shrink-0">
                                  {getMemberInitials(member.name)}
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                {member.directory && (
                                  <span className="text-[9px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400 block">
                                    {member.directory}
                                  </span>
                                )}
                                <p className="text-[12.5px] font-bold text-gray-900 dark:text-slate-100 leading-snug truncate">
                                  {member.name}
                                </p>
                                <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-emerald-100/80 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 text-[10px] font-extrabold uppercase tracking-wide">
                                  {member.designation}
                                </span>
                                {member.joiningDate && (
                                  <p className="text-[10px] text-gray-500 dark:text-slate-400 mt-0.5">
                                    Joined: {member.joiningDate}
                                  </p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                    {!isUser &&
                      msg.richCard === "auditReports" &&
                      msg.auditReports &&
                      msg.auditReports.length > 0 && (
                        <div className="mt-2.5 space-y-2">
                          {msg.auditReports.map((report) => (
                            <div
                              key={report.id}
                              className="rounded-xl border border-emerald-200 dark:border-slate-700 bg-gray-50/90 dark:bg-slate-900/90 p-2.5 flex items-center justify-between gap-2.5 shadow-xs"
                            >
                              <div className="flex items-start gap-2 min-w-0">
                                <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center flex-shrink-0">
                                  <FileText className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-[12px] font-bold text-gray-900 dark:text-slate-100 leading-snug truncate">
                                    {report.title}
                                  </p>
                                  {report.date && (
                                    <p className="text-[10px] font-semibold text-gray-500 dark:text-slate-400 mt-0.5">
                                      Published on {report.date}
                                    </p>
                                  )}
                                </div>
                              </div>

                              {report.file && (
                                <a
                                  href={report.file}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-bold transition-colors flex-shrink-0"
                                >
                                  <span>View</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                    {!isUser &&
                      msg.suggestedLinks &&
                      msg.suggestedLinks.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {msg.suggestedLinks.map((link) => (
                            <Link
                              key={`${msg.id}-${link.href}`}
                              href={link.href}
                              onClick={() => setIsOpen(false)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-900 border transition-colors ${
                                msg.blocked
                                  ? "border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50"
                                  : "border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-50 dark:hover:bg-emerald-900/40"
                              }`}
                            >
                              {link.label}
                              <ArrowUpRight className="w-3 h-3" />
                            </Link>
                          ))}
                        </div>
                      )}

                    {/* Per-Message Listen / Stop Voice Button */}
                    {!isUser && isSpeechSynthesisSupported() && (
                      <div className="mt-2 pt-1.5 border-t border-gray-100 dark:border-slate-700/70 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            if (speakingMsgId === msg.id) {
                              stopBotSpeech();
                              setSpeakingMsgId(null);
                            } else {
                              unlockBotAudio();
                              speakReply(msg.id, msg.content);
                            }
                          }}
                          className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-gray-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-300 transition-colors cursor-pointer"
                        >
                          {speakingMsgId === msg.id ? (
                            <>
                              <Square className="w-2.5 h-2.5 fill-current text-rose-500" />
                              <span className="text-rose-600 dark:text-rose-400">
                                Stop Voice
                              </span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3 h-3" />
                              <span>Listen</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Quick public / suggested questions after assistant replies */}
            {!isLoading &&
              messages[messages.length - 1]?.role === "assistant" && (
                <div className="pt-1 pl-9">
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-gray-500 dark:text-slate-400 mb-2">
                    <Sparkles className="w-3 h-3 text-primary" />
                    <span>
                      {messages.length === 1
                        ? "Quick public questions"
                        : "Suggested questions"}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_PROMPTS.filter((prompt) => {
                      const lastUserPrompt = [...messages]
                        .reverse()
                        .find((m) => m.role === "user")
                        ?.content.trim()
                        .toLowerCase();
                      return prompt.toLowerCase() !== lastUserPrompt;
                    }).map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void sendMessage(prompt)}
                        className="text-left text-[11px] font-medium px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:border-primary hover:text-primary dark:hover:border-primary transition-colors cursor-pointer"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

            {isLoading && (
              <div className="flex items-end gap-2">
                <div className="w-7 h-7 rounded-full bg-white border border-emerald-200 dark:border-slate-700 flex-shrink-0 relative overflow-hidden p-0.5 shadow-xs animate-bot-wave">
                  <Image
                    src="/ngo-logo-badge.png"
                    alt="BSPNWS typing"
                    fill
                    sizes="28px"
                    className="object-contain"
                  />
                </div>
                <div className="bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-2xl rounded-bl-sm px-3.5 py-2.5 shadow-sm flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce [animation-delay:0ms]" />
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce [animation-delay:150ms]" />
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce [animation-delay:300ms]" />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Active Listening Indicator */}
          {isListening && (
            <div className="px-3.5 py-1.5 bg-rose-50 dark:bg-rose-950/40 border-t border-rose-100 dark:border-rose-900/50 flex items-center justify-between gap-2 text-[11px] text-rose-700 dark:text-rose-300 font-semibold">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                <span>Listening... Speak your question</span>
              </div>
              <button
                type="button"
                onClick={handleToggleListening}
                className="underline text-[10.5px] cursor-pointer"
              >
                Stop
              </button>
            </div>
          )}

          {/* Error Banner */}
          {errorText && (
            <div className="px-3.5 py-1.5 bg-red-50 dark:bg-red-950/40 border-t border-red-100 dark:border-red-900/50 text-[11px] text-red-700 dark:text-red-300">
              {errorText}
            </div>
          )}

          {/* Input Form */}
          <form
            onSubmit={handleSubmit}
            className="p-2.5 bg-white dark:bg-[#0f172a] border-t border-gray-200 dark:border-slate-800 flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isListening
                  ? "Listening to your voice..."
                  : "Ask or tap mic to speak..."
              }
              maxLength={1500}
              disabled={isLoading}
              className="flex-1 bg-gray-100 dark:bg-slate-800/90 text-gray-900 dark:text-slate-100 placeholder:text-gray-500 dark:placeholder:text-slate-400 text-xs sm:text-[13px] rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 disabled:opacity-60"
            />
            <button
              type="button"
              onClick={handleToggleListening}
              disabled={isLoading}
              title={isListening ? "Stop voice input" : "Speak your question"}
              aria-label={isListening ? "Stop voice input" : "Speak your question"}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors flex-shrink-0 cursor-pointer disabled:opacity-50 ${
                isListening
                  ? "bg-rose-600 hover:bg-rose-500 text-white animate-pulse shadow-md shadow-rose-500/30"
                  : "bg-gray-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 border border-gray-200 dark:border-slate-700"
              }`}
            >
              {isListening ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              aria-label="Send message"
              className="w-9 h-9 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-300 dark:disabled:bg-slate-700 text-white flex items-center justify-center transition-colors flex-shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Animated Walking & Activity Bot Mascot Launcher */}
      <AnimatedBotMascot
        isChatOpen={isOpen}
        isHome={isHome}
        isVolunteerDashboard={isVolunteerDashboard}
        isMuted={isMuted}
        onToggleChat={handleToggleChat}
        onToggleMute={handleToggleMute}
      />
    </div>
  );
}
