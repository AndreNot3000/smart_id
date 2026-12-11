"use client";

import { useState, useEffect, useRef, useCallback } from "react";

import { getApiUrl } from "@/lib/config";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Course {
  id?: string;
  _id?: string;
  name: string;
  code: string;
}

interface VoiceIntentResult {
  intent:
    | "mark_attendance"
    | "create_quiz"
    | "view_attendance"
    | "view_schedule"
    | "view_grades"
    | "view_students"
    | "send_announcement"
    | "help"
    | "unrecognized";
  params: {
    courseHint?: string | null;
    topic?: string | null;
    count?: number | null;
    message?: string | null;
  };
  confirmation: string;
  unrecognized: boolean;
}

interface VoiceLecturerBarProps {
  courses?: Course[];
  onAction: (intent: string, params: Record<string, unknown>) => void;
}

type VoiceState = "idle" | "listening" | "processing" | "confirming" | "success" | "error";

// ---------------------------------------------------------------------------
// Web Speech API type shim
// ---------------------------------------------------------------------------

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

// ---------------------------------------------------------------------------
// Intent label helpers
// ---------------------------------------------------------------------------

const INTENT_ICONS: Record<string, string> = {
  mark_attendance: "✅",
  create_quiz: "📝",
  view_attendance: "📊",
  view_schedule: "📅",
  view_grades: "🏆",
  view_students: "👥",
  send_announcement: "📢",
  help: "💡",
  unrecognized: "❓",
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function VoiceLecturerBar({ courses = [], onAction }: VoiceLecturerBarProps) {
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [transcript, setTranscript] = useState("");
  const [alternatives, setAlternatives] = useState<string[]>([]);
  const [intentResult, setIntentResult] = useState<VoiceIntentResult | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSupported, setIsSupported] = useState(true);
  const [audioLevel, setAudioLevel] = useState(15); // 0 - 100 for visualizer
  
  const recognitionRef = useRef<any>(null);
  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  // Check browser support
  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) setIsSupported(false);
  }, []);

  // Spacebar hotkey — start/stop listening (only when not focused on an input)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || (e.target as HTMLElement)?.isContentEditable) return;
      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        if (voiceState === "idle") startListening();
        else if (voiceState === "listening") stopListening();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [voiceState]);

  // Audio level analyzer setup for visualizer
  const startAudioAnalyzer = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;
      
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      
      const updateVolume = () => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = dataArray.length - 1; i >= 0; i--) {
          sum += dataArray[i];
        }
        const average = sum / dataArray.length;
        const normalized = Math.min(100, Math.max(15, (average / 128) * 100));
        setAudioLevel(normalized);
        animFrameRef.current = requestAnimationFrame(updateVolume);
      };
      
      updateVolume();
    } catch {
      // Audio level visualizer fallback to random animation if mic stream access fails
    }
  };

  const stopAudioAnalyzer = () => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    setAudioLevel(15);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      stopAudioAnalyzer();
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
    };
  }, []);

  const startListening = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setIsSupported(false);
      return;
    }

    const recognition: any = new SR();
    // Prioritize user's preferred locale / English Nigeria / English US
    recognition.lang = navigator.language || "en-NG";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 5; // Multi-accent search across 5 alternatives!
    recognitionRef.current = recognition;

    recognition.onstart = () => {
      setVoiceState("listening");
      setTranscript("");
      setAlternatives([]);
      setErrorMessage("");
      startAudioAnalyzer();
    };

    recognition.onresult = (event: any) => {
      let interim = "";
      let final = "";
      const altList: string[] = [];

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        // Extract all 5 speech alternatives for multi-accent matching
        for (let a = 0; a < result.length; a++) {
          if (result[a]?.transcript) {
            altList.push(result[a].transcript.trim());
          }
        }
        if (result.isFinal) final += result[0].transcript;
        else interim += result[0].transcript;
      }
      setTranscript(final || interim);
      setAlternatives(altList);
    };

    recognition.onerror = (event: any) => {
      stopAudioAnalyzer();
      if (event.error === "no-speech") {
        setErrorMessage("No speech detected. Try speaking closer to your microphone.");
      } else if (event.error === "not-allowed") {
        setErrorMessage("Microphone access denied. Please check browser permissions.");
      } else {
        setErrorMessage(`Voice error: ${event.error}`);
      }
      setVoiceState("error");
      setTimeout(() => setVoiceState("idle"), 3500);
    };

    recognition.onend = () => {
      stopAudioAnalyzer();
      setVoiceState((prev) => {
        if (prev === "listening") {
          return "processing";
        }
        return prev;
      });
    };

    recognition.start();
  }, []);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    stopAudioAnalyzer();
  }, []);

  // When state becomes "processing", send transcript to backend
  useEffect(() => {
    if (voiceState !== "processing") return;
    if (!transcript.trim()) {
      setVoiceState("idle");
      return;
    }
    processTranscript(transcript);
  }, [voiceState]);

  const processTranscript = async (text: string) => {
    try {
      const token = sessionStorage.getItem("accessToken");
      const res = await fetch(getApiUrl("/api/ai/voice"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ transcript: text, alternatives }),
      });

      const data: any = await res.json();

      if (!res.ok || data.error) {
        setErrorMessage(data.error || "AI service error. Please try again.");
        setVoiceState("error");
        setTimeout(() => setVoiceState("idle"), 3500);
        return;
      }

      if (data.unrecognized || data.intent === "unrecognized") {
        setErrorMessage(data.confirmation || "Command not recognised. Try saying 'What's my schedule today'.");
        setVoiceState("error");
        setTimeout(() => setVoiceState("idle"), 3500);
        return;
      }

      setIntentResult(data);
      setVoiceState("confirming");
    } catch {
      setErrorMessage("Could not connect to voice assistant. Please check your network.");
      setVoiceState("error");
      setTimeout(() => setVoiceState("idle"), 3500);
    }
  };

  const handleConfirm = () => {
    if (!intentResult) return;
    onAction(intentResult.intent, intentResult.params as Record<string, unknown>);
    setVoiceState("success");
    successTimerRef.current = setTimeout(() => {
      setVoiceState("idle");
      setIntentResult(null);
      setTranscript("");
    }, 2200);
  };

  const handleCancel = () => {
    setIntentResult(null);
    setTranscript("");
    setVoiceState("idle");
  };

  if (!isSupported) return null;

  return (
    <>
      <style>{`
        .vlb-container {
          position: fixed;
          bottom: 24px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 9990;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          pointer-events: none;
        }

        /* ── Full Listening Overlay Card ── */
        .vlb-active-card {
          pointer-events: auto;
          background: linear-gradient(145deg, #0f172a 0%, #1e1b4b 100%);
          border: 1.5px solid rgba(99,102,241,0.5);
          border-radius: 20px;
          padding: 20px 24px;
          width: 380px;
          box-shadow: 0 20px 50px rgba(0,0,0,0.7), 0 0 30px rgba(99,102,241,0.25);
          animation: vlb-active-in 0.25s cubic-bezier(0.34,1.56,0.64,1) forwards;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
        }
        @keyframes vlb-active-in {
          from { opacity: 0; transform: translateY(14px) scale(0.92); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }

        .vlb-mic-pulse-ring {
          position: relative;
          width: 56px;
          height: 56px;
          border-radius: 50%;
          background: linear-gradient(135deg, #ef4444, #dc2626);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          box-shadow: 0 0 0 0 rgba(239,68,68,0.5);
          animation: vlb-aura 1.5s ease-in-out infinite;
          margin-bottom: 12px;
        }
        @keyframes vlb-aura {
          0% { box-shadow: 0 0 0 0 rgba(239,68,68,0.7); }
          70% { box-shadow: 0 0 0 18px rgba(239,68,68,0); }
          100% { box-shadow: 0 0 0 0 rgba(239,68,68,0); }
        }

        .vlb-visualizer-bars {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          height: 28px;
          margin-bottom: 12px;
        }
        .vlb-bar {
          width: 4px;
          border-radius: 4px;
          background: linear-gradient(180deg, #f87171, #ef4444);
          transition: height 0.08s ease-out;
        }

        .vlb-listening-heading {
          font-size: 15px;
          font-weight: 700;
          color: #fecdd3;
          letter-spacing: 0.02em;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .vlb-live-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #ef4444;
          animation: vlb-dot-blink 1s ease-in-out infinite;
        }
        @keyframes vlb-dot-blink { 50% { opacity: 0.3; } }

        .vlb-live-transcript-box {
          background: rgba(0,0,0,0.3);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 12px;
          padding: 10px 14px;
          width: 100%;
          min-height: 52px;
          max-height: 90px;
          overflow-y: auto;
          margin: 12px 0 14px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .vlb-transcript-text {
          font-size: 14px;
          color: #e2e8f0;
          font-weight: 500;
          line-height: 1.4;
          word-break: break-word;
        }
        .vlb-placeholder-text {
          font-size: 13px;
          color: #64748b;
          font-style: italic;
        }

        .vlb-stop-btn {
          background: rgba(239,68,68,0.15);
          border: 1px solid rgba(239,68,68,0.35);
          color: #fca5a5;
          padding: 8px 18px;
          border-radius: 30px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.15s, color 0.15s;
          pointer-events: auto;
        }
        .vlb-stop-btn:hover {
          background: rgba(239,68,68,0.3);
          color: #fff;
        }

        /* ── Confirmation Card ── */
        .vlb-confirm-card {
          pointer-events: auto;
          background: #0f172a;
          border: 1px solid rgba(99,102,241,0.4);
          border-radius: 18px;
          padding: 18px 22px;
          width: 360px;
          box-shadow: 0 16px 48px rgba(0,0,0,0.65);
          animation: vlb-card-in 0.22s cubic-bezier(0.34,1.56,0.64,1) forwards;
        }
        .vlb-confirm-intent {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 10px;
        }
        .vlb-confirm-icon {
          font-size: 26px;
          line-height: 1;
        }
        .vlb-confirm-text {
          font-size: 14px;
          color: #e2e8f0;
          line-height: 1.45;
          font-weight: 500;
        }
        .vlb-confirm-actions {
          display: flex;
          gap: 10px;
          margin-top: 16px;
        }
        .vlb-btn {
          flex: 1;
          padding: 10px;
          border-radius: 12px;
          border: none;
          font-size: 13.5px;
          font-weight: 600;
          cursor: pointer;
          transition: opacity 0.15s, transform 0.15s;
          font-family: inherit;
          pointer-events: auto;
        }
        .vlb-btn:hover { opacity: 0.9; transform: scale(0.98); }
        .vlb-btn-confirm {
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          color: #fff;
          box-shadow: 0 4px 14px rgba(99,102,241,0.4);
        }
        .vlb-btn-cancel {
          background: rgba(255,255,255,0.07);
          color: #94a3b8;
          border: 1px solid rgba(255,255,255,0.12);
        }

        /* ── Pill Bar (Idle) ── */
        .vlb-pill {
          pointer-events: auto;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 11px 22px;
          border-radius: 40px;
          border: 1px solid rgba(99,102,241,0.3);
          background: rgba(15,15,26,0.92);
          backdrop-filter: blur(14px);
          box-shadow: 0 6px 28px rgba(0,0,0,0.5);
          cursor: pointer;
          transition: border-color 0.2s, box-shadow 0.2s, transform 0.2s;
          user-select: none;
        }
        .vlb-pill:hover {
          border-color: rgba(99,102,241,0.6);
          box-shadow: 0 8px 32px rgba(99,102,241,0.3);
          transform: translateY(-2px);
        }
        .vlb-pill:active { transform: scale(0.97); }

        .vlb-pill-idle .vlb-mic-icon { color: #818cf8; font-size: 18px; }
        .vlb-pill-idle .vlb-label { font-size: 13.5px; color: #cbd5e1; font-weight: 600; }
        .vlb-pill-idle .vlb-hotkey {
          font-size: 11px;
          color: #64748b;
          background: rgba(255,255,255,0.06);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 5px;
          padding: 2px 7px;
          font-weight: 500;
        }

        /* Processing Spinner */
        .vlb-spinner {
          width: 20px;
          height: 20px;
          border: 2px solid rgba(99,102,241,0.3);
          border-top-color: #818cf8;
          border-radius: 50%;
          animation: vlb-spin 0.7s linear infinite;
        }
        @keyframes vlb-spin { to { transform: rotate(360deg); } }

        /* Success & Error Pills */
        .vlb-pill-success { border-color: rgba(74,222,128,0.5); background: rgba(6,78,59,0.9); }
        .vlb-success-label { font-size: 13.5px; color: #4ade80; font-weight: 600; }

        .vlb-pill-error { border-color: rgba(239,68,68,0.5); background: rgba(69,10,10,0.9); }
        .vlb-error-label { font-size: 12.5px; color: #fca5a5; max-width: 260px; }

        @media (max-width: 480px) {
          .vlb-active-card, .vlb-confirm-card { width: calc(100vw - 32px); }
          .vlb-pill { padding: 9px 18px; }
          .vlb-hotkey { display: none; }
        }
      `}</style>

      <div className="vlb-container">
        {/* ── 1. ACTIVE LISTENING OVERLAY ── */}
        {voiceState === "listening" && (
          <div className="vlb-active-card" role="dialog" aria-label="Listening to voice command">
            <div className="vlb-mic-pulse-ring">🎤</div>
            
            <div className="vlb-listening-heading">
              <span className="vlb-live-dot" />
              LISTENING NOW
            </div>

            {/* Dynamic Volume Visualizer Bars */}
            <div className="vlb-visualizer-bars">
              {[0.6, 1, 1.4, 0.9, 1.2, 0.7, 1.1].map((multiplier, idx) => (
                <div
                  key={idx}
                  className="vlb-bar"
                  style={{
                    height: `${Math.min(28, Math.max(6, (audioLevel * multiplier) / 3))}px`,
                  }}
                />
              ))}
            </div>

            {/* Real-time Spoken Transcript Box */}
            <div className="vlb-live-transcript-box">
              {transcript ? (
                <div className="vlb-transcript-text">&ldquo;{transcript}&rdquo;</div>
              ) : (
                <div className="vlb-placeholder-text">Speak your command clearly…</div>
              )}
            </div>

            <button
              className="vlb-stop-btn"
              onClick={stopListening}
              aria-label="Stop recording"
            >
              ✓ Done Speaking (Stop)
            </button>
          </div>
        )}

        {/* ── 2. CONFIRMATION MODAL ── */}
        {voiceState === "confirming" && intentResult && (
          <div className="vlb-confirm-card" role="dialog" aria-label="Voice command confirmation">
            <div className="vlb-confirm-intent">
              <div className="vlb-confirm-icon">
                {INTENT_ICONS[intentResult.intent] || "🎤"}
              </div>
              <div className="vlb-confirm-text">
                {intentResult.confirmation}
              </div>
            </div>
            
            <div style={{ fontSize: "11.5px", color: "#64748b", margin: "4px 0 10px" }}>
              Heard: &ldquo;{transcript}&rdquo;
            </div>

            <div className="vlb-confirm-actions">
              <button
                id="vlb-confirm-btn"
                className="vlb-btn vlb-btn-confirm"
                onClick={handleConfirm}
              >
                ✓ Confirm Action
              </button>
              <button
                id="vlb-cancel-btn"
                className="vlb-btn vlb-btn-cancel"
                onClick={handleCancel}
              >
                ✕ Cancel
              </button>
            </div>
          </div>
        )}

        {/* ── 3. IDLE PILL BAR ── */}
        {voiceState === "idle" && (
          <div
            id="vlb-mic-btn"
            className="vlb-pill vlb-pill-idle"
            onClick={startListening}
            role="button"
            aria-label="Start voice command"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && startListening()}
          >
            <span className="vlb-mic-icon">🎤</span>
            <span className="vlb-label">Voice Commands</span>
            <span className="vlb-hotkey">Space</span>
          </div>
        )}

        {/* ── 4. PROCESSING PILL ── */}
        {voiceState === "processing" && (
          <div className="vlb-pill">
            <div className="vlb-spinner" />
            <span className="vlb-label" style={{ color: "#a5b4fc", fontSize: "13px" }}>
              Resolving: &ldquo;{transcript.slice(0, 35)}{transcript.length > 35 ? "…" : ""}&rdquo;
            </span>
          </div>
        )}

        {/* ── 5. SUCCESS PILL ── */}
        {voiceState === "success" && (
          <div className="vlb-pill vlb-pill-success">
            <span className="vlb-success-icon">✅</span>
            <span className="vlb-success-label">Action executed!</span>
          </div>
        )}

        {/* ── 6. ERROR PILL ── */}
        {voiceState === "error" && (
          <div className="vlb-pill vlb-pill-error">
            <span className="vlb-error-icon">⚠️</span>
            <span className="vlb-error-label">{errorMessage}</span>
          </div>
        )}
      </div>
    </>
  );
}
