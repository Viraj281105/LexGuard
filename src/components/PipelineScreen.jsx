import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Loader2, Shield, Cpu } from "lucide-react";
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar } from "recharts";
import clsx from "clsx";

const STAGES = [
  { name: "Document Parsing", desc: "Identifying parties, jurisdiction, contract type" },
  { name: "Clause Extraction", desc: "Isolating every clause and obligation" },
  { name: "Adversarial Classification", desc: "Assessing each clause from your perspective" },
  { name: "Consequence Simulation", desc: "Projecting real-world outcomes" },
  { name: "Risk Scoring", desc: "Calculating 5-dimensional risk vitals" },
  { name: "Negotiation Intelligence", desc: "Generating counter-clause suggestions" },
  { name: "Plain English Translation", desc: "Translating legalese to plain language" },
];

const PulsingDot = () => (
  <span className="relative flex h-2.5 w-2.5 mr-2">
    <span className="absolute inline-flex h-full w-full rounded-full bg-[#C8A97E] opacity-75 animate-ping" />
    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#C8A97E]" />
  </span>
);

function StageRow({ stage, index, currentStage }) {
  const isComplete = index < currentStage;
  const isActive = index === currentStage;
  const isPending = index > currentStage;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.08, duration: 0.4, ease: "easeOut" }}
      className={clsx(
        "relative flex items-start gap-4 py-3 pl-4 pr-3 rounded-xl transition-all duration-300",
        isActive && "bg-[#C8A97E]/[0.08] border-l-2 border-[#C8A97E]",
        isPending && "opacity-40"
      )}
    >
      <div className="relative flex-shrink-0 mt-0.5">
        {isComplete && (
          <div className="w-7 h-7 rounded-full bg-[#C8A97E] flex items-center justify-center">
            <Check className="w-4 h-4 text-black" strokeWidth={3} />
          </div>
        )}
        {isActive && (
          <div className="w-7 h-7 rounded-full border-2 border-[#C8A97E] flex items-center justify-center">
            <motion.div
              className="w-7 h-7 absolute rounded-full border-2 border-[#C8A97E]"
              animate={{ scale: [1, 1.5, 1], opacity: [0.6, 0, 0.6] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            />
            <Loader2 className="w-3.5 h-3.5 text-[#C8A97E] animate-spin" />
          </div>
        )}
        {isPending && (
          <div className="w-7 h-7 rounded-full border border-[#9A9490]/30 flex items-center justify-center">
            <span className="text-[11px] font-medium text-[#9A9490]/60">{index + 1}</span>
          </div>
        )}
      </div>

      <div className="flex flex-col min-w-0">
        <span className={clsx("text-base font-medium leading-tight", isActive ? "text-[#C8A97E]" : "text-white")}>
          {stage.name}
        </span>
        <span className={clsx("text-sm mt-1 leading-snug", isActive ? "text-[#9A9490]" : "text-[#9A9490]/75")}>
          {stage.desc}
        </span>
      </div>
    </motion.div>
  );
}

export default function PipelineScreen({ currentStage = 0, currentStageLabel = "", fileName = "" }) {
  const pct = Math.min(100, Math.round(((currentStage + 1) / STAGES.length) * 100));
  const scanData = [
    { axis: "Financial", v: Math.min(100, 25 + currentStage * 12) },
    { axis: "Privacy", v: Math.min(100, 20 + currentStage * 13) },
    { axis: "Power", v: Math.min(100, 30 + currentStage * 10) },
    { axis: "Exit", v: Math.min(100, 15 + currentStage * 14) },
    { axis: "IP Risk", v: Math.min(100, 35 + currentStage * 11) },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="relative min-h-screen w-full flex flex-col items-center justify-center bg-base-bg bg-grid overflow-hidden px-4 sm:px-6 lg:px-10 py-10"
    >
      <div className="scan-line absolute inset-0 pointer-events-none z-[1]" />

      <div className="relative z-10 w-full max-w-[1400px] mx-auto">
        <div className="flex items-center justify-center mb-8">
          <PulsingDot />
          <span className="text-sm text-[#9A9490] tracking-wide uppercase font-medium">
            Analyzing: {fileName || "Contract"}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* LEFT: 7-Stage Pipeline */}
          <div className="lg:col-span-7 surface-glass rounded-2xl p-6 sm:p-8 relative">
            <div className="flex flex-col gap-1">
              {STAGES.map((stage, i) => (
                <StageRow key={i} stage={stage} index={i} currentStage={currentStage} />
              ))}
            </div>
          </div>

          {/* RIGHT: Live Telemetry & Scan Radar */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="surface-glass rounded-2xl p-6 flex flex-col items-center text-center">
              <div className="flex items-center justify-between w-full mb-2">
                <span className="text-xs font-semibold uppercase tracking-widest text-[#9A9490] flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-[#C8A97E]" />
                  Live Risk Scan
                </span>
                <span className="text-sm font-bold text-[#C8A97E]">{pct}%</span>
              </div>

              <div className="w-full h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="72%" data={scanData}>
                    <PolarGrid stroke="var(--color-border)" />
                    <PolarAngleAxis dataKey="axis" tick={{ fill: "var(--color-text-muted)", fontSize: 12 }} />
                    <Radar
                      dataKey="v"
                      stroke="var(--color-brand)"
                      fill="var(--color-brand)"
                      fillOpacity={0.28}
                      strokeWidth={2}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={currentStageLabel || currentStage}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.35 }}
                className="surface-glass rounded-2xl px-6 py-6 text-center"
              >
                <p className="text-xs uppercase tracking-[0.2em] text-[#C8A97E] mb-2 font-semibold flex items-center justify-center gap-2">
                  <Shield className="w-4 h-4" /> Currently Processing
                </p>
                <p className="text-xl font-semibold text-white">
                  {currentStageLabel || STAGES[currentStage]?.desc || "Initializing…"}
                </p>

                <div className="mt-5 w-full h-2 rounded-full overflow-hidden" style={{ background: "var(--color-elevated)" }}>
                  <motion.div
                    className="h-full bg-gradient-to-r from-[#C8A97E] to-[#E8D5B5]"
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                  />
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
