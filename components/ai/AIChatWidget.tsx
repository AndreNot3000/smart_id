"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { getApiUrl } from "@/lib/config";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  feedback?: "up" | "down" | null;
  isStreaming?: boolean;
}

interface AIChatWidgetProps {
  userType: "student" | "lecturer" | "admin";
  userName?: string;
}

// ---------------------------------------------------------------------------
// Quick suggestion chips per role
// ---------------------------------------------------------------------------

const STUDENT_CHIPS = [
  "When is my exam?",
  "What's due this week?",
  "Download my ID card",
  "When's my next class?",
  "What fees do I owe?",
  "My attendance this semester",
  "What's my GPA?",
];

const LECTURER_CHIPS = [
  "Email students who failed",
  "Grade assignment submissions",
  "Generate attendance report",
  "Show students absent today",
  "Show quiz average scores",
  "My classes today",
];

const ADMIN_CHIPS = [
  "Who hasn't paid school fees?",
  "Show today's attendance",
  "How many students registered?",
  "Which courses have no lecturer?",
  "Students at risk this semester",
  "Total revenue this month",
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function generateId() {
  return Math.random().toString(36).slice(2, 11);
}

/** Markdown → HTML: bold, italic, inline code, bullet + numbered lists, blockquotes, line breaks, links */
function renderMarkdown(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    // Links: [text](url)
    .replace(
      /\[([^\]]+)\]\(([^)]+)\)/g,
      '<a href="$2" data-download-url="$2" class="ai-download-btn inline-flex items-center gap-1.5 px-3 py-1.5 my-1 bg-purple-600/30 hover:bg-purple-600/50 border border-purple-500/40 text-purple-200 rounded-lg text-xs font-semibold transition-all shadow-sm cursor-pointer">$1</a>'
    )
    // Bold
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    // Italic
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    // Inline code
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    // Blockquotes
    .replace(/^&gt;\s+(.+)$/gm, "<blockquote>$1</blockquote>")
    // Numbered list items
    .replace(/^\d+\.\s+(.+)$/gm, '<li class="ai-li-num">$1</li>')
    // Bullet list items
    .replace(/^[•\-]\s+(.+)$/gm, "<li>$1</li>")
    // Wrap consecutive <li> groups
    .replace(/((?:<li[^>]*>.*?<\/li>\s*)+)/g, "<ul>$1</ul>")
    // Line breaks
    .replace(/\n/g, "<br/>");
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/** Clean markdown & raw symbols for smooth, natural Siri/Alexa speech output */
function cleanTextForSpeech(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // Keep link text, strip URL
    .replace(/[*_~`#>-]/g, " ") // Remove markdown syntax symbols
    .replace(/₦(\d+)/g, "$1 Naira") // Read currency symbol out loud
    .replace(/\s+/g, " ") // Collapse whitespace
    .trim();
}

/** Triggers natural Text-to-Speech (TTS) speech output */
function speakText(text: string, onEnd?: () => void): () => void {
  if (typeof window === "undefined" || !window.speechSynthesis) return () => {};

  window.speechSynthesis.cancel();
  const clean = cleanTextForSpeech(text);
  if (!clean) return () => {};

  const utterance = new SpeechSynthesisUtterance(clean);
  utterance.rate = 1.05;
  utterance.pitch = 1.0;

  const voices = window.speechSynthesis.getVoices();
  const preferredVoice =
    voices.find(
      (v) =>
        (v.name.includes("Natural") ||
          v.name.includes("Google") ||
          v.name.includes("Samantha") ||
          v.name.includes("Karen") ||
          v.name.includes("Daniel") ||
          v.name.includes("Alex")) &&
        v.lang.startsWith("en")
    ) || voices.find((v) => v.lang.startsWith("en"));

  if (preferredVoice) {
    utterance.voice = preferredVoice;
  }

  if (onEnd) {
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
  }

  window.speechSynthesis.speak(utterance);

  return () => {
    window.speechSynthesis.cancel();
  };
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function AIChatWidget({ userType, userName }: AIChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [hasGreeted, setHasGreeted] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [isVoiceOutputEnabled, setIsVoiceOutputEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const voiceRecognitionRef = useRef<any>(null);
  const voiceOutputEnabledRef = useRef(true);
  const chips = userType === "lecturer" ? LECTURER_CHIPS : userType === "admin" ? ADMIN_CHIPS : STUDENT_CHIPS;

  // Keep voice output ref in sync
  useEffect(() => {
    voiceOutputEnabledRef.current = isVoiceOutputEnabled;
    if (!isVoiceOutputEnabled && typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [isVoiceOutputEnabled]);

  // Stop speaking when chat widget closes
  useEffect(() => {
    if (!isOpen && typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [isOpen]);

  // Pre-warm browser SpeechSynthesis voices on mount to eliminate voice start delay
  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.getVoices();
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = () => {
          window.speechSynthesis.getVoices();
        };
      }
    }
  }, []);

  // Check voice support
  useEffect(() => {
    setVoiceSupported(
      !!(window.SpeechRecognition || (window as any).webkitSpeechRecognition)
    );
  }, []);

  // Scroll to bottom whenever messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Load history when panel first opens
  useEffect(() => {
    if (!isOpen) return;

    // Focus input
    setTimeout(() => inputRef.current?.focus(), 150);

    // Load persistent history from backend
    if (!historyLoaded) {
      loadHistory();
    }
  }, [isOpen]);

  const loadHistory = async () => {
    try {
      const token = sessionStorage.getItem("accessToken");
      const res = await fetch(getApiUrl("/api/ai/history"), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Failed to load history");
      const data = await res.json();
      setHistoryLoaded(true);

      if (data.messages && data.messages.length > 0) {
        const loadedMessages: Message[] = data.messages.map((m: any) => ({
          id: generateId(),
          role: m.role,
          content: m.content,
          timestamp: m.timestamp ? new Date(m.timestamp) : new Date(),
        }));
        setMessages(loadedMessages);
        setHasGreeted(true);
      } else {
        // No history — show greeting
        showGreeting();
      }
    } catch {
      setHistoryLoaded(true);
      showGreeting();
    }
  };

  const showGreeting = () => {
    if (hasGreeted) return;
    const greeting: Message = {
      id: generateId(),
      role: "assistant",
      content: `Hi ${userName ? userName : "there"}! 👋 I'm **Campus AI**, your AI School Secretary. I have live access to your ${
        userType === "student"
          ? "schedule, fees, attendance, GPA, and announcements"
          : userType === "admin"
          ? "students, lecturers, courses, payments, attendance records, and institution data"
          : "courses, student submissions, quiz deadlines, and announcements"
      }. What would you like to know?`,
      timestamp: new Date(),
    };
    setMessages([greeting]);
    setHasGreeted(true);
  };

  const saveHistory = useCallback(
    async (newMessages: Array<{ role: string; content: string; timestamp: Date }>) => {
      try {
        const token = sessionStorage.getItem("accessToken");
        await fetch(getApiUrl("/api/ai/history"), {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            messages: newMessages.map((m) => ({
              role: m.role,
              content: m.content,
              timestamp: m.timestamp,
            })),
          }),
        });
      } catch {
        // Non-critical: history save failure is silent
      }
    },
    []
  );

  const clearHistory = async () => {
    try {
      const token = sessionStorage.getItem("accessToken");
      await fetch(getApiUrl("/api/ai/history"), {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
    } catch {
      // silent
    }
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setMessages([]);
    setHasGreeted(false);
    showGreeting();
  };

  const stopStreaming = () => {
    abortControllerRef.current?.abort();
    setIsStreaming(false);
    setIsLoading(false);
    // Mark the last streaming message as complete
    setMessages((prev) =>
      prev.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m))
    );
  };

  const speechQueueRef = useRef<string[]>([]);
  const isSpeakingQueueRef = useRef(false);
  const sendMessageRef = useRef<(text: string) => Promise<void>>(async () => {});

  const processSpeechQueue = useCallback(() => {
    if (isSpeakingQueueRef.current || speechQueueRef.current.length === 0) return;
    const nextSentence = speechQueueRef.current.shift();
    if (!nextSentence) return;

    isSpeakingQueueRef.current = true;
    setIsSpeaking(true);

    speakText(nextSentence, () => {
      isSpeakingQueueRef.current = false;
      if (speechQueueRef.current.length > 0) {
        processSpeechQueue();
      } else {
        setIsSpeaking(false);
      }
    });
  }, []);

  const queueSentenceForSpeech = useCallback(
    (sentence: string) => {
      if (!voiceOutputEnabledRef.current) return;
      const clean = cleanTextForSpeech(sentence);
      if (!clean || clean.length < 2) return;
      speechQueueRef.current.push(clean);
      processSpeechQueue();
    },
    [processSpeechQueue]
  );

  const startVoiceInput = useCallback(() => {
    const SR = window.SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;

    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
    speechQueueRef.current = [];
    isSpeakingQueueRef.current = false;

    const recognition = new SR();
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;
    voiceRecognitionRef.current = recognition;

    let hasSent = false;

    recognition.onstart = () => setIsRecordingVoice(true);
    recognition.onresult = (event: any) => {
      let currentText = "";
      let isFinal = false;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        currentText += event.results[i][0].transcript;
        if (event.results[i].isFinal) isFinal = true;
      }
      const trimmedText = currentText.trim();
      if (trimmedText) {
        setInput(trimmedText);
        if (isFinal && !hasSent) {
          hasSent = true;
          try { recognition.stop(); } catch {}
          setIsRecordingVoice(false);
          sendMessageRef.current(trimmedText);
        }
      }
    };

    recognition.onend = () => {
      setIsRecordingVoice(false);
    };

    recognition.onerror = () => setIsRecordingVoice(false);
    recognition.start();
  }, []);

  const stopVoiceInput = () => {
    try { voiceRecognitionRef.current?.stop(); } catch {}
    setIsRecordingVoice(false);
  };

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isLoading || isStreaming) return;

      // Clear any previous speech queue
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      speechQueueRef.current = [];
      isSpeakingQueueRef.current = false;
      setIsSpeaking(false);

      const userMsg: Message = {
        id: generateId(),
        role: "user",
        content: trimmed,
        timestamp: new Date(),
      };

      // Build history snapshot before adding new user message
      const historySnapshot = messages
        .filter((m) => m.role === "user" || m.role === "assistant")
        .slice(-30)
        .map((m) => ({ role: m.role, content: m.content }));

      setMessages((prev) => [...prev, userMsg]);
      setInput("");
      setIsLoading(true);

      // Reset textarea height
      if (inputRef.current) {
        inputRef.current.style.height = "auto";
      }

      // Create placeholder assistant message for streaming
      const assistantId = generateId();
      const assistantMsg: Message = {
        id: assistantId,
        role: "assistant",
        content: "",
        timestamp: new Date(),
        isStreaming: true,
      };

      // Abort controller for Stop button
      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const token = sessionStorage.getItem("accessToken");

        const res = await fetch(getApiUrl("/api/ai/chat"), {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ message: trimmed, history: historySnapshot }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          // Non-streaming error (e.g., 500)
          const errData = await res.json().catch(() => ({}));
          setMessages((prev) => [
            ...prev,
            {
              id: assistantId,
              role: "assistant",
              content:
                errData.error ||
                "Sorry, I couldn't get a response. Please try again.",
              timestamp: new Date(),
            },
          ]);
          setIsLoading(false);
          return;
        }

        // ── Consume SSE stream ────────────────────────────────────────────────
        setIsLoading(false);
        setIsStreaming(true);
        setMessages((prev) => [...prev, assistantMsg]);

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let accumulated = "";
        let buffer = "";
        let unspokenSpeechBuffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? ""; // keep incomplete line in buffer

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const dataStr = line.slice(6).trim();
            if (!dataStr) continue;

            try {
              const payload = JSON.parse(dataStr);

              if (payload.error) {
                accumulated = payload.error;
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, content: payload.error, isStreaming: false }
                      : m
                  )
                );
                break;
              }

              if (payload.status) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, content: `⏳ ${payload.status}`, isStreaming: true }
                      : m
                  )
                );
                accumulated = "";
                unspokenSpeechBuffer = "";
                continue;
              }

              if (payload.token) {
                accumulated += payload.token;

                // Real-time sentence-by-sentence speech streaming (< 300ms latency)
                if (voiceOutputEnabledRef.current) {
                  unspokenSpeechBuffer += payload.token;
                  const match = unspokenSpeechBuffer.match(/^([\s\S]+?[.?!:\n]+)(\s+[\s\S]*|$)/);
                  if (match) {
                    const completedSentence = match[1];
                    unspokenSpeechBuffer = match[2] || "";
                    queueSentenceForSpeech(completedSentence);
                  }
                }

                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, content: accumulated, isStreaming: true }
                      : m
                  )
                );
              }

              if (payload.done) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId ? { ...m, isStreaming: false } : m
                  )
                );
                // Save to persistent history
                saveHistory([
                  { role: "user", content: trimmed, timestamp: userMsg.timestamp },
                  { role: "assistant", content: accumulated, timestamp: new Date() },
                ]);

                // Flush remaining sentence buffer for speech
                if (voiceOutputEnabledRef.current && unspokenSpeechBuffer.trim()) {
                  queueSentenceForSpeech(unspokenSpeechBuffer.trim());
                  unspokenSpeechBuffer = "";
                }

                break;
              }
            } catch {
              // Skip malformed SSE lines
            }
          }
        }
      } catch (err: any) {
        if (err?.name === "AbortError") {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, isStreaming: false } : m
            )
          );
        } else {
          setMessages((prev) => {
            const filtered = prev.filter((m) => m.id !== assistantId);
            return [
              ...filtered,
              {
                id: assistantId,
                role: "assistant" as const,
                content:
                  "I'm having trouble connecting right now. Please check your connection and try again.",
                timestamp: new Date(),
                isStreaming: false,
              },
            ];
          });
        }
      } finally {
        setIsLoading(false);
        setIsStreaming(false);
        abortControllerRef.current = null;
      }
    },
    [messages, isLoading, isStreaming, saveHistory, queueSentenceForSpeech]
  );

  useEffect(() => {
    sendMessageRef.current = sendMessage;
  }, [sendMessage]);

  const setFeedback = (id: string, feedback: "up" | "down") => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, feedback: m.feedback === feedback ? null : feedback } : m
      )
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <>
      {/* ── Styles ── */}
      <style>{`
        .ai-widget-fab {
          position: fixed;
          bottom: 24px;
          right: 24px;
          z-index: 9999;
          width: 54px;
          height: 54px;
          border-radius: 50%;
          background: linear-gradient(135deg, #6366f1 0%, #a855f7 100%);
          border: 1.5px solid rgba(255,255,255,0.2);
          box-shadow: 0 8px 25px rgba(99,102,241,0.5), 0 0 0 1px rgba(255,255,255,0.1);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.2s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.2s;
        }
        .ai-widget-fab:hover {
          transform: scale(1.08);
          box-shadow: 0 12px 30px rgba(168,85,247,0.65);
        }
        .ai-widget-fab:active { transform: scale(0.95); }

        .ai-panel {
          position: fixed;
          bottom: 90px;
          right: 24px;
          z-index: 9998;
          width: 400px;
          height: 600px;
          max-height: calc(100vh - 110px);
          border-radius: 20px;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          background: #0c0c1a;
          border: 1px solid rgba(99,102,241,0.2);
          box-shadow: 0 28px 70px rgba(0,0,0,0.7), 0 0 0 1px rgba(99,102,241,0.08);
          transform-origin: bottom right;
          animation: ai-panel-in 0.28s cubic-bezier(0.34,1.56,0.64,1) forwards;
          font-family: 'Inter', sans-serif;
        }
        @keyframes ai-panel-in {
          from { opacity: 0; transform: scale(0.82) translateY(16px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }

        .ai-header {
          padding: 14px 16px;
          display: flex;
          align-items: center;
          gap: 10px;
          background: linear-gradient(135deg, #1a1740 0%, #14102e 100%);
          border-bottom: 1px solid rgba(99,102,241,0.15);
          flex-shrink: 0;
        }
        .ai-header-avatar {
          width: 38px;
          height: 38px;
          border-radius: 50%;
          background: linear-gradient(135deg, #6366f1, #a855f7);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 18px;
          flex-shrink: 0;
          box-shadow: 0 0 14px rgba(139,92,246,0.5);
        }
        .ai-header-info { flex: 1; min-width: 0; }
        .ai-header-name {
          font-size: 14px;
          font-weight: 700;
          color: #e2e8f0;
          letter-spacing: 0.01em;
        }
        .ai-header-status {
          font-size: 11px;
          color: #818cf8;
          display: flex;
          align-items: center;
          gap: 4px;
          margin-top: 1px;
        }
        .ai-status-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #4ade80;
          animation: ai-blink 2.5s ease-in-out infinite;
        }
        @keyframes ai-blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.35; }
        }
        .ai-header-actions {
          display: flex;
          gap: 6px;
          align-items: center;
        }
        .ai-icon-btn {
          background: rgba(255,255,255,0.06);
          border: none;
          border-radius: 8px;
          width: 30px;
          height: 30px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          color: #94a3b8;
          font-size: 14px;
          transition: background 0.15s, color 0.15s;
          flex-shrink: 0;
        }
        .ai-icon-btn:hover { background: rgba(255,255,255,0.12); color: #e2e8f0; }
        .ai-icon-btn.active { background: rgba(99,102,241,0.25); color: #a5b4fc; border: 1px solid rgba(99,102,241,0.3); }
        .ai-icon-btn.danger:hover { background: rgba(239,68,68,0.15); color: #f87171; }

        .ai-speaking-bar {
          padding: 6px 14px;
          background: linear-gradient(90deg, rgba(99,102,241,0.2), rgba(168,85,247,0.2));
          border-bottom: 1px solid rgba(168,85,247,0.3);
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 11.5px;
          color: #d8b4fe;
        }
        .ai-speaking-stop {
          background: rgba(239,68,68,0.25);
          border: 1px solid rgba(239,68,68,0.4);
          color: #fca5a5;
          padding: 2px 8px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 11px;
          font-weight: 600;
        }
        .ai-speaking-stop:hover { background: rgba(239,68,68,0.4); }

        .ai-messages {
          flex: 1;
          overflow-y: auto;
          padding: 14px 12px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          scrollbar-width: thin;
          scrollbar-color: rgba(99,102,241,0.25) transparent;
        }
        .ai-messages::-webkit-scrollbar { width: 4px; }
        .ai-messages::-webkit-scrollbar-thumb { background: rgba(99,102,241,0.25); border-radius: 4px; }

        .ai-msg-row {
          display: flex;
          flex-direction: column;
          position: relative;
        }
        .ai-msg-row.user { align-items: flex-end; }
        .ai-msg-row.assistant { align-items: flex-start; }

        .ai-bubble {
          max-width: 90%;
          padding: 10px 14px;
          border-radius: 18px;
          font-size: 13.5px;
          line-height: 1.6;
          animation: ai-bubble-in 0.2s ease-out;
          position: relative;
          word-break: break-word;
        }
        @keyframes ai-bubble-in {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .ai-bubble-user {
          background: linear-gradient(135deg, #6366f1, #7c3aed);
          color: #fff;
          border-bottom-right-radius: 4px;
        }
        .ai-bubble-assistant {
          background: rgba(255,255,255,0.055);
          border: 1px solid rgba(255,255,255,0.08);
          color: #cbd5e1;
          border-bottom-left-radius: 4px;
        }
        .ai-bubble-assistant strong { color: #e2e8f0; }
        .ai-bubble-assistant em { color: #a5b4fc; font-style: italic; }
        .ai-bubble-assistant code {
          background: rgba(99,102,241,0.18);
          color: #a5b4fc;
          padding: 1px 6px;
          border-radius: 5px;
          font-size: 12.5px;
          font-family: 'Fira Mono', monospace;
        }
        .ai-bubble-assistant blockquote {
          border-left: 3px solid #6366f1;
          padding-left: 10px;
          color: #94a3b8;
          margin: 4px 0;
          font-style: italic;
        }
        .ai-bubble-assistant ul { margin: 6px 0 2px 14px; padding: 0; }
        .ai-bubble-assistant li { margin: 3px 0; }
        .ai-bubble-assistant .ai-li-num { list-style-type: decimal; }

        /* Streaming cursor */
        .ai-streaming-cursor {
          display: inline-block;
          width: 2px;
          height: 14px;
          background: #818cf8;
          margin-left: 2px;
          vertical-align: middle;
          animation: ai-cursor-blink 0.8s step-end infinite;
        }
        @keyframes ai-cursor-blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }

        /* Timestamp */
        .ai-timestamp {
          font-size: 10px;
          color: #475569;
          margin-top: 3px;
          padding: 0 4px;
          opacity: 0;
          transition: opacity 0.2s;
        }
        .ai-msg-row:hover .ai-timestamp { opacity: 1; }

        /* Feedback buttons */
        .ai-feedback {
          display: flex;
          gap: 4px;
          margin-top: 4px;
          padding: 0 4px;
          opacity: 0;
          transition: opacity 0.2s;
        }
        .ai-msg-row:hover .ai-feedback { opacity: 1; }
        .ai-feedback-btn {
          background: none;
          border: none;
          cursor: pointer;
          font-size: 13px;
          padding: 2px 5px;
          border-radius: 6px;
          color: #64748b;
          transition: background 0.15s, transform 0.15s;
          line-height: 1;
        }
        .ai-feedback-btn:hover { background: rgba(255,255,255,0.07); transform: scale(1.15); }
        .ai-feedback-btn.active { color: #818cf8; }

        .ai-typing {
          align-self: flex-start;
          display: flex;
          align-items: center;
          gap: 5px;
          padding: 12px 16px;
          background: rgba(255,255,255,0.055);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 18px;
          border-bottom-left-radius: 4px;
        }
        .ai-typing span {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #818cf8;
          animation: ai-dot-bounce 1.3s ease-in-out infinite;
        }
        .ai-typing span:nth-child(2) { animation-delay: 0.15s; }
        .ai-typing span:nth-child(3) { animation-delay: 0.3s; }
        @keyframes ai-dot-bounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.5; }
          40% { transform: translateY(-6px); opacity: 1; }
        }

        .ai-chips {
          padding: 0 12px 8px;
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          flex-shrink: 0;
        }
        .ai-chip {
          background: rgba(99,102,241,0.1);
          border: 1px solid rgba(99,102,241,0.22);
          color: #a5b4fc;
          border-radius: 20px;
          padding: 5px 12px;
          font-size: 11.5px;
          cursor: pointer;
          white-space: nowrap;
          transition: background 0.15s, color 0.15s, border-color 0.15s, transform 0.15s;
          font-family: 'Inter', sans-serif;
          font-weight: 500;
        }
        .ai-chip:hover {
          background: rgba(99,102,241,0.22);
          color: #c7d2fe;
          border-color: rgba(99,102,241,0.45);
          transform: translateY(-1px);
        }
        .ai-chip:disabled { opacity: 0.35; cursor: not-allowed; transform: none; }

        .ai-input-area {
          padding: 8px 12px 12px;
          display: flex;
          gap: 8px;
          align-items: flex-end;
          border-top: 1px solid rgba(255,255,255,0.05);
          background: rgba(255,255,255,0.015);
          flex-shrink: 0;
        }
        .ai-textarea {
          flex: 1;
          background: rgba(255,255,255,0.07);
          border: 1px solid rgba(255,255,255,0.09);
          border-radius: 13px;
          color: #e2e8f0;
          font-size: 16px;
          padding: 9px 13px;
          resize: none;
          outline: none;
          font-family: 'Inter', sans-serif;
          line-height: 1.5;
          max-height: 100px;
          transition: border-color 0.15s;
          scrollbar-width: none;
        }
        .ai-textarea:focus { border-color: rgba(99,102,241,0.45); }
        .ai-textarea::placeholder { color: #3d4a60; }
        .ai-textarea::-webkit-scrollbar { display: none; }

        @media (max-width: 640px) {
          .ai-panel {
            bottom: 0 !important;
            right: 0 !important;
            left: 0 !important;
            top: 0 !important;
            width: 100vw !important;
            height: 100vh !important;
            height: 100dvh !important;
            max-height: none !important;
            border-radius: 0 !important;
            border: none !important;
          }
          .ai-textarea {
            font-size: 16px !important;
          }
          .ai-widget-fab {
            bottom: 16px !important;
            right: 16px !important;
          }
        }

        .ai-input-btns {
          display: flex;
          flex-direction: column;
          gap: 5px;
          flex-shrink: 0;
        }
        .ai-send-btn {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          border: none;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          color: #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: opacity 0.15s, transform 0.15s;
          font-size: 14px;
          box-shadow: 0 2px 10px rgba(99,102,241,0.4);
        }
        .ai-send-btn:hover:not(:disabled) { opacity: 0.88; transform: scale(1.06); }
        .ai-send-btn:disabled { opacity: 0.3; cursor: not-allowed; box-shadow: none; }

        .ai-stop-btn {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          border: 1px solid rgba(239,68,68,0.4);
          background: rgba(239,68,68,0.1);
          color: #f87171;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background 0.15s, transform 0.15s;
          font-size: 12px;
          font-weight: 700;
        }
        .ai-stop-btn:hover { background: rgba(239,68,68,0.2); transform: scale(1.06); }

        .ai-mic-btn {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          border: 1px solid rgba(255,255,255,0.1);
          background: rgba(255,255,255,0.05);
          color: #94a3b8;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background 0.15s, color 0.15s, transform 0.15s;
          font-size: 15px;
        }
        .ai-mic-btn:hover { background: rgba(99,102,241,0.15); color: #a5b4fc; }
        .ai-mic-btn.recording {
          background: rgba(239,68,68,0.15);
          border-color: rgba(239,68,68,0.4);
          color: #f87171;
          animation: ai-mic-pulse 1s ease-in-out infinite;
        }
        @keyframes ai-mic-pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(239,68,68,0.4); }
          50% { box-shadow: 0 0 0 6px rgba(239,68,68,0); }
        }
        .ai-widget-fab.open {
          display: none !important;
        }
      `}</style>

      {/* ── FAB Button ── */}
      <button
        id="ai-chat-fab"
        className={`ai-widget-fab ${isOpen ? "open" : ""}`}
        onClick={() => setIsOpen((o) => !o)}
        aria-label="Open Campus AI assistant"
        title="Campus AI Assistant"
      >
        {isOpen ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
            <path d="M18 6L6 18M6 6l12 12"/>
          </svg>
        ) : (
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8">
            <path d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2 22l4.832-1.438A9.96 9.96 0 0 0 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2z" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M8 10h8M8 14h5" strokeLinecap="round"/>
          </svg>
        )}
      </button>

      {/* ── Chat Panel ── */}
      {isOpen && (
        <div id="ai-chat-panel" className="ai-panel" role="dialog" aria-label="Campus AI chat panel">
          {/* Header */}
          <div className="ai-header">
            <div className="ai-header-avatar">🤖</div>
            <div className="ai-header-info">
              <div className="ai-header-name">Campus AI</div>
              <div className="ai-header-status">
                <span className="ai-status-dot" />
                {isSpeaking
                  ? "Speaking out loud…"
                  : isStreaming
                  ? "Responding…"
                  : "Live voice assistant"}
              </div>
            </div>
            <div className="ai-header-actions">
              {/* Voice output toggle */}
              <button
                className={`ai-icon-btn ${isVoiceOutputEnabled ? "active" : ""}`}
                onClick={() => setIsVoiceOutputEnabled((v) => !v)}
                title={
                  isVoiceOutputEnabled
                    ? "Voice Output Active (Click to Mute)"
                    : "Voice Output Muted (Click to Enable)"
                }
                aria-label="Toggle voice output"
              >
                {isVoiceOutputEnabled ? "🔊" : "🔇"}
              </button>
              {/* Clear conversation */}
              <button
                className="ai-icon-btn danger"
                onClick={clearHistory}
                title="Clear conversation"
                aria-label="Clear conversation"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>
                </svg>
              </button>
              {/* Close */}
              <button
                className="ai-icon-btn"
                onClick={() => setIsOpen(false)}
                aria-label="Close AI assistant"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M18 6L6 18M6 6l12 12"/>
                </svg>
              </button>
            </div>
          </div>

          {/* Active Speaking Indicator Bar */}
          {isSpeaking && (
            <div className="ai-speaking-bar">
              <span>🔊 Campus AI is speaking out loud…</span>
              <button
                className="ai-speaking-stop"
                onClick={() => {
                  if (typeof window !== "undefined" && window.speechSynthesis) {
                    window.speechSynthesis.cancel();
                  }
                  setIsSpeaking(false);
                }}
              >
                Stop 🛑
              </button>
            </div>
          )}

          {/* Messages */}
          <div
            className="ai-messages"
            id="ai-messages-list"
            onClick={async (e) => {
              const target = e.target as HTMLElement;
              const btn = target.closest("a[data-download-url]") as HTMLAnchorElement | null;
              if (!btn) return;
              e.preventDefault();
              const url = btn.getAttribute("data-download-url");
              if (!url) return;
              try {
                const token = sessionStorage.getItem("accessToken");
                const res = await fetch(getApiUrl(url), {
                  headers: token ? { Authorization: `Bearer ${token}` } : {},
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) {
                  alert(data.error || data.message || "Action request failed.");
                  return;
                }
                if (data.fileData) {
                  let blobUrl = data.fileData;
                  if (!data.fileData.startsWith("blob:") && !data.fileData.startsWith("http")) {
                    const cleanBase64 = data.fileData.replace(/^data:[^;]+;base64,/, "");
                    const byteChars = atob(cleanBase64);
                    const byteNumbers = new Array(byteChars.length);
                    for (let i = 0; i < byteChars.length; i++) {
                      byteNumbers[i] = byteChars.charCodeAt(i);
                    }
                    const byteArray = new Uint8Array(byteNumbers);
                    const blob = new Blob([byteArray], { type: data.fileType || "application/octet-stream" });
                    blobUrl = URL.createObjectURL(blob);
                  }
                  const link = document.createElement("a");
                  link.href = blobUrl;
                  link.download = data.fileName || "course-material";
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                  if (blobUrl.startsWith("blob:")) {
                    setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
                  }
                } else if (data.message) {
                  setMessages((prev) => [
                    ...prev,
                    {
                      id: `action-${Date.now()}`,
                      role: "assistant",
                      content: `🔔 **System Action Notice**\n\n${data.message}`,
                      timestamp: new Date(),
                    },
                  ]);
                }
              } catch (err) {
                console.error("Error executing action from AI chat link:", err);
              }
            }}
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`ai-msg-row ${msg.role}`}
              >
                <div
                  className={`ai-bubble ${
                    msg.role === "user" ? "ai-bubble-user" : "ai-bubble-assistant"
                  }`}
                >
                  {msg.role === "assistant" ? (
                    <>
                      <span
                        dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content) }}
                      />
                      {msg.isStreaming && (
                        <span className="ai-streaming-cursor" aria-hidden="true" />
                      )}
                    </>
                  ) : (
                    msg.content
                  )}
                </div>
                <span className="ai-timestamp">{formatTime(msg.timestamp)}</span>
                {msg.role === "assistant" && !msg.isStreaming && msg.content && (
                  <div className="ai-feedback">
                    <button
                      className={`ai-feedback-btn ${msg.feedback === "up" ? "active" : ""}`}
                      onClick={() => setFeedback(msg.id, "up")}
                      title="Helpful"
                      aria-label="Mark as helpful"
                    >
                      👍
                    </button>
                    <button
                      className={`ai-feedback-btn ${msg.feedback === "down" ? "active" : ""}`}
                      onClick={() => setFeedback(msg.id, "down")}
                      title="Not helpful"
                      aria-label="Mark as not helpful"
                    >
                      👎
                    </button>
                  </div>
                )}
              </div>
            ))}
            {isLoading && !isStreaming && (
              <div className="ai-typing" aria-label="AI is thinking">
                <span /><span /><span />
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick chips — only when conversation is fresh */}
          {messages.length <= 1 && (
            <div className="ai-chips">
              {chips.map((chip) => (
                <button
                  key={chip}
                  className="ai-chip"
                  disabled={isLoading || isStreaming}
                  onClick={() => sendMessage(chip)}
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          {/* Input area */}
          <div className="ai-input-area">
            <textarea
              id="ai-chat-input"
              ref={inputRef}
              className="ai-textarea"
              rows={1}
              placeholder="Ask me anything… (Enter to send)"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                e.target.style.height = "auto";
                e.target.style.height = Math.min(e.target.scrollHeight, 100) + "px";
              }}
              onKeyDown={handleKeyDown}
              disabled={isLoading || isStreaming}
              aria-label="Type your message"
            />
            <div className="ai-input-btns">
              {/* Voice mic button */}
              {voiceSupported && (
                <button
                  className={`ai-mic-btn ${isRecordingVoice ? "recording" : ""}`}
                  onClick={isRecordingVoice ? stopVoiceInput : startVoiceInput}
                  disabled={isLoading || isStreaming}
                  title={isRecordingVoice ? "Stop voice input" : "Speak your question"}
                  aria-label={isRecordingVoice ? "Stop voice input" : "Voice input"}
                >
                  🎤
                </button>
              )}
              {/* Stop / Send */}
              {isStreaming ? (
                <button
                  id="ai-stop-btn"
                  className="ai-stop-btn"
                  onClick={stopStreaming}
                  title="Stop generating"
                  aria-label="Stop generating"
                >
                  ■
                </button>
              ) : (
                <button
                  id="ai-send-btn"
                  className="ai-send-btn"
                  onClick={() => sendMessage(input)}
                  disabled={isLoading || isStreaming || !input.trim()}
                  aria-label="Send message"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>
                  </svg>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
