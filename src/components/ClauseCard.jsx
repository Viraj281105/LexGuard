/** Expandable clause card with Courtroom tabs, Consequence Simulator, Negotiation Punch, Plain English toggle, and TTS. */
import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Volume2, Square } from "lucide-react";
import clsx from "clsx";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function badgeClass(severity) {
  switch (severity) {
    case "critical":
      return "badge-critical";
    case "high":
      return "badge-high";
    case "medium":
      return "badge-medium";
    case "low":
      return "badge-low";
    default:
      return "badge-medium";
  }
}

const COURTROOM_TABS = [
  { key: "prosecution", label: "Prosecution" },
  { key: "defense", label: "Defense" },
  { key: "verdict", label: "Verdict" },
];

const TAB_TINT = {
  prosecution: "bg-[#FF3B3B]/[0.04] border-l-2 border-[#FF3B3B]/30",
  defense: "bg-[#00C851]/[0.04] border-l-2 border-[#00C851]/30",
  verdict: "bg-[#C8A97E]/[0.04] border-l-2 border-[#C8A97E]/30",
};

// ---------------------------------------------------------------------------
// Section label helper
// ---------------------------------------------------------------------------
function SectionLabel({ children }) {
  return (
    <p className="text-[10px] uppercase tracking-[0.25em] text-[#C8A97E] font-semibold mb-2">
      {children}
    </p>
  );
}

// ---------------------------------------------------------------------------
// ClauseCard
// ---------------------------------------------------------------------------

/**
 * Renders an expandable clause analysis card with all LexGuard features.
 *
 * @param {object}  props
 * @param {object}  props.clause         - A single clause object from the Gemini analysis result.
 *   Includes: id, title, category, severity, originalText, legalExplanation, plainEnglish,
 *   isIndustryStandard, courtroom ({ prosecution, defense, verdict }),
 *   consequences ([{ scenario, outcome, severity }]),
 *   negotiationPunch ({ original, suggested, reasoning }).
 * @param {boolean} [props.isPlainEnglish=false] - When true, displays plain English explanations
 *   instead of formal legal analysis.
 * @returns {React.ReactElement|null}
 */
export default function ClauseCard({ clause, isPlainEnglish = false, onLocate }) {
  const [courtroomTab, setCourtroomTab] = useState("prosecution");
  const [ttsState, setTtsState] = useState("idle");
  const audioRef = useRef(null);
  const sourceRef = useRef(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      try { sourceRef.current?.stop(); } catch {}
      try { window.speechSynthesis?.cancel(); } catch {}
      try {
        if (audioRef.current && audioRef.current.state !== "closed") {
          audioRef.current.close();
        }
      } catch {}
    };
  }, []);

  if (!clause) return null;

  const {
    title,
    category,
    severity,
    originalText,
    legalExplanation,
    plainEnglish,
    isIndustryStandard,
    courtroom,
    consequences,
    negotiationPunch,
  } = clause;

  // ── TTS Handler ──
  // Tries the backend /v1/tts proxy first, and falls back to the browser's
  // built-in SpeechSynthesis API so audio works 100% locally with no extra keys.
  const handleTTS = async () => {
    if (ttsState === "playing") {
      try { sourceRef.current?.stop(); } catch {}
      try { window.speechSynthesis?.cancel(); } catch {}
      setTtsState("idle");
      return;
    }
    if (ttsState === "loading") return;
    setTtsState("loading");

    const playBrowserTTS = () => {
      if (typeof window === "undefined" || !window.speechSynthesis) {
        setTtsState("idle");
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(courtroom.prosecution);
      utter.rate = 0.95;
      utter.onend = () => setTtsState("idle");
      utter.onerror = () => setTtsState("idle");
      setTtsState("playing");
      window.speechSynthesis.speak(utter);
    };

    try {
      const apiUrl = (import.meta.env.VITE_API_URL || "http://localhost:18473").replace(/\/$/, "");
      const apiKey = import.meta.env.VITE_API_KEY || "";
      const res = await fetch(`${apiUrl}/v1/tts`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(apiKey ? { "X-API-Key": apiKey } : {}) },
        body: JSON.stringify({ text: courtroom.prosecution }),
      });

      if (!res.ok) {
        playBrowserTTS();
        return;
      }

      const data = await res.json();
      const binaryStr = atob(data.audioContent || "");
      const bytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
      }
      const ctx = new AudioContext();
      audioRef.current = ctx;
      ctx.decodeAudioData(bytes.buffer, (decodedBuffer) => {
        const source = ctx.createBufferSource();
        source.buffer = decodedBuffer;
        source.connect(ctx.destination);
        sourceRef.current = source;
        source.onended = () => setTtsState("idle");
        source.start();
        setTtsState("playing");
      });
    } catch {
      playBrowserTTS();
    }
  };

  return (
    <motion.div
      role="article"
      aria-label={title}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className={clsx(
        "surface-glass rounded-2xl overflow-hidden w-full",
        severity === "critical" && "glow-critical",
        severity === "high" && "glow-brand"
      )}
    >
      {/* ================================================================
          SECTION 1 — Clause Header
          ================================================================ */}
      <div className="px-6 pt-5 pb-4 border-b border-[#22222E]">
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-xl text-white font-semibold leading-snug">
            {title}
          </h3>
          <span className={clsx("flex-shrink-0 mt-0.5", badgeClass(severity))}>
            {severity}
          </span>
        </div>

        <div className="flex items-center gap-2 mt-2.5">
          <span className="text-xs px-3 py-1 rounded-full bg-[#22222E] text-[#D2CEC8] font-medium">
            {category}
          </span>
          {isIndustryStandard ? (
            <span className="text-xs px-3 py-1 rounded-full bg-[#00C851]/10 text-[#00C851] font-medium">
              Industry Standard
            </span>
          ) : (
            <span className="text-xs px-3 py-1 rounded-full bg-[#FF3B3B]/10 text-[#FF3B3B] font-medium">
              Non-Standard
            </span>
          )}
        </div>
      </div>

      {/* ================================================================
          SECTION 2 — Original Clause Text
          ================================================================ */}
      <div role="region" aria-label="Original clause text" className="px-6 py-4 border-b border-[#22222E]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9A9490]">Original Clause</span>
          {onLocate && (
            <button
              type="button"
              onClick={() => onLocate(originalText)}
              className="text-xs font-medium text-[#C8A97E] hover:underline"
            >
              View in Contract
            </button>
          )}
        </div>
        <div
          className="border-l-2 border-[#C8A97E]/50 rounded-r-lg px-4 py-3.5"
          style={{ background: "var(--color-elevated)" }}
        >
          <p className="text-base leading-relaxed" style={{ color: "var(--color-text-primary)" }}>
            {originalText}
          </p>
        </div>
      </div>

      {/* ================================================================
          SECTION 3 — Explanation (Legal / Plain English toggle)
          ================================================================ */}
      <div className="px-6 py-4 border-b border-[#22222E]">
        <AnimatePresence mode="wait">
          <motion.div
            key={isPlainEnglish ? "plain" : "legal"}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <SectionLabel>
              {isPlainEnglish ? "Plain English" : "Legal Analysis"}
            </SectionLabel>
            <p className="text-base text-white/95 leading-relaxed">
              {isPlainEnglish ? plainEnglish : legalExplanation}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ================================================================
          SECTION 4 — Clause Courtroom
          ================================================================ */}
      {courtroom && (
        <div className="px-6 py-4 border-b border-[#22222E]">
          <SectionLabel>⚖️ Clause Courtroom</SectionLabel>

          {/* Tab bar */}
          <div role="tablist" className="flex border-b border-[#22222E] mb-3">
            {COURTROOM_TABS.map((tab) => (
              <button
                key={tab.key}
                role="tab"
                aria-selected={courtroomTab === tab.key}
                aria-controls={`courtroom-tabpanel-${clause.id}`}
                onClick={() => setCourtroomTab(tab.key)}
                className={clsx(
                  "flex-1 pb-2.5 text-sm font-semibold tracking-wide transition-colors",
                  courtroomTab === tab.key
                    ? "text-[#C8A97E] border-b-2 border-[#C8A97E]"
                    : "text-[#9A9490] hover:text-white"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={courtroomTab}
              role="tabpanel"
              id={`courtroom-tabpanel-${clause.id}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className={clsx("rounded-lg px-4 py-3.5", TAB_TINT[courtroomTab])}
            >
              {courtroomTab === "prosecution" ? (
                <div className="relative">
                  <p className="text-base leading-relaxed text-white/90 pr-8">
                    {courtroom.prosecution}
                  </p>
                  <button
                    onClick={handleTTS}
                    aria-label={ttsState === 'playing' ? 'Stop audio' : 'Listen to prosecution'}
                    className="absolute top-0 right-0 p-1 cursor-pointer border-0 bg-transparent transition-colors"
                    title={ttsState === "playing" ? "Stop narration" : "Listen to prosecution"}
                  >
                    {ttsState === "idle" && (
                      <Volume2 className="w-4 h-4 text-[#C8A97E]/60 hover:text-[#C8A97E] transition-colors" />
                    )}
                    {ttsState === "loading" && (
                      <div className="w-4 h-4 rounded-full border-2 border-[#C8A97E]/30 border-t-[#C8A97E] animate-spin" />
                    )}
                    {ttsState === "playing" && (
                      <Square className="w-4 h-4 text-[#C8A97E]" />
                    )}
                  </button>
                </div>
              ) : (
                <p className="text-base leading-relaxed text-white/90">
                  {courtroom[courtroomTab]}
                </p>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      )}

      {/* ================================================================
          SECTION 5 — Consequence Simulator
          ================================================================ */}
      {consequences && consequences.length > 0 && (
        <div role="region" aria-label="Consequence simulator" className="px-6 py-4 border-b border-[#22222E]">
          <SectionLabel>Consequence Simulator</SectionLabel>
          <div className="space-y-3">
            {consequences.map((c, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1, duration: 0.3, ease: "easeOut" }}
                className="bg-[#0A0A0F]/50 rounded-lg px-4 py-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-base text-white/95">{c.scenario}</p>
                  <span className={clsx("flex-shrink-0 mt-0.5", badgeClass(c.severity))}>
                    {c.severity}
                  </span>
                </div>
                <p className="text-sm text-[#C4C0BA] mt-2 leading-relaxed">
                  {c.outcome}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* ================================================================
          SECTION 6 — Negotiation Punch
          ================================================================ */}
      {negotiationPunch && (
        <div role="region" aria-label="Negotiation punch" className="px-6 py-4">
          <SectionLabel>👊 Negotiation Punch</SectionLabel>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-1">
            {/* Their Clause */}
            <div>
              <p className="text-xs uppercase tracking-widest text-[#FF3B3B]/90 font-semibold mb-1.5">
                Their Clause
              </p>
              <div className="border-l-2 border-[#FF3B3B]/40 bg-[#FF3B3B]/[0.04] rounded-r-lg px-3.5 py-3">
                <p className="text-sm text-white/90 leading-relaxed">
                  {negotiationPunch.original}
                </p>
              </div>
            </div>

            {/* Your Counter */}
            <div>
              <p className="text-xs uppercase tracking-widest text-[#00C851]/90 font-semibold mb-1.5">
                Your Counter
              </p>
              <div className="border-l-2 border-[#00C851]/40 bg-[#00C851]/[0.04] rounded-r-lg px-3.5 py-3">
                <p className="text-sm text-white/90 leading-relaxed">
                  {negotiationPunch.suggested}
                </p>
              </div>
            </div>
          </div>

          {/* Reasoning */}
          <div className="mt-3">
            <p className="text-xs uppercase tracking-widest text-[#9A9490] font-semibold mb-1">
              Why This Works
            </p>
            <p className="text-sm text-[#C4C0BA] leading-relaxed">
              {negotiationPunch.reasoning}
            </p>
          </div>
        </div>
      )}
    </motion.div>
  );
}
