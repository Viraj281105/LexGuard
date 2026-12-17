/** Main analysis dashboard: full-width master-detail layout with clause inspector & vitals. */
import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  ArrowLeft,
  ToggleLeft,
  ToggleRight,
  AlertTriangle,
  Search,
  ExternalLink,
  Download,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  BarChart3,
} from "lucide-react";
import clsx from "clsx";
import AnalyticsDeck from "./AnalyticsDeck";
import ClauseCard from "./ClauseCard";
import { toMarkdownReport } from "../lib/report";

const SEVERITY_FILTERS = ["All", "Critical", "High", "Medium", "Low"];

const SEV_DOT = {
  critical: "bg-[#FF3B3B]",
  high: "bg-[#FF8C00]",
  medium: "bg-[#FFD700]",
  low: "bg-[#00C851]",
};

export default function DashboardScreen({
  analysisResult,
  fileName,
  rawText = "",
  isPlainEnglish,
  onTogglePlainEnglish,
  onReset,
}) {
  const [activeFilter, setActiveFilter] = useState("All");
  const [selectedId, setSelectedId] = useState(null);
  const [showCharts, setShowCharts] = useState(true);
  const [showContract, setShowContract] = useState(false);
  const [highlightQuote, setHighlightQuote] = useState("");
  const markRef = useRef(null);

  useEffect(() => {
    if (showContract && highlightQuote && markRef.current) {
      markRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [showContract, highlightQuote]);

  if (!analysisResult) return null;

  const {
    contractType,
    partiesInvolved,
    jurisdiction,
    overallScore,
    riskLevel,
    vitals,
    summary,
    totalClauses,
    criticalCount,
    highCount,
    mediumCount,
    lowCount,
    clauses = [],
    legalSources = [],
    warnings = [],
    missingProtections = [],
    disclaimer = "LexGuard provides automated analysis for information only. It is not legal advice. Consult a qualified lawyer before signing.",
  } = analysisResult;

  const filteredClauses = clauses.filter(
    (c) => activeFilter === "All" || c.severity.toLowerCase() === activeFilter.toLowerCase()
  );

  const activeIdx = Math.max(
    0,
    filteredClauses.findIndex((c) => c.id === selectedId)
  );
  const activeClause = filteredClauses[activeIdx] || null;

  const handleDownloadReport = () => {
    const md = toMarkdownReport(analysisResult, fileName);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(fileName || "contract").replace(/\.[^.]+$/, "")}-lexguard-report.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLocate = (quote) => {
    setHighlightQuote(quote);
    setShowContract(true);
  };

  const renderHighlightedText = () => {
    if (!highlightQuote) return rawText;
    const idx = rawText.toLowerCase().indexOf(highlightQuote.slice(0, 60).toLowerCase());
    if (idx === -1) return rawText;
    const end = Math.min(rawText.length, idx + highlightQuote.length);
    return (
      <>
        {rawText.slice(0, idx)}
        <mark ref={markRef} className="bg-[#C8A97E]/30 text-white px-1 rounded">
          {rawText.slice(idx, end)}
        </mark>
        {rawText.slice(end)}
      </>
    );
  };

  const countFor = (f) =>
    f === "All" ? totalClauses
      : f === "Critical" ? criticalCount
      : f === "High" ? highCount
      : f === "Medium" ? mediumCount
      : lowCount;

  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 pb-10">
      {/* COMMAND BAR */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5 pb-4 border-b border-[#22222E]">
        <div className="flex flex-wrap items-center gap-4">
          <button
            onClick={onReset}
            aria-label="Back to upload screen"
            className="flex items-center gap-2 text-sm font-medium text-[#C4C0BA] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Upload
          </button>
          <div className="h-4 w-px bg-[#22222E]" />
          <div className="flex items-center gap-2 text-sm font-medium">
            <FileText className="w-4 h-4 text-[#C8A97E]" />
            <span className="text-white truncate max-w-[320px]">{fileName}</span>
          </div>
          {legalSources.length > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C8A97E]/10 border border-[#C8A97E]/30">
              <Search className="w-3.5 h-3.5 text-[#C8A97E]" />
              <span className="text-xs font-semibold uppercase tracking-wider text-[#C8A97E]">
                Cited Sources
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setShowCharts((v) => !v)}
            className="flex items-center gap-2 text-sm px-3.5 py-1.5 rounded-lg border border-[#22222E] text-[#C4C0BA] hover:text-white hover:border-[#C8A97E]/50 transition-colors"
          >
            <BarChart3 className="w-4 h-4" />
            {showCharts ? "Hide Charts" : "Show Charts"}
          </button>
          {rawText && (
            <button
              onClick={() => setShowContract((v) => !v)}
              className="flex items-center gap-2 text-sm px-3.5 py-1.5 rounded-lg border border-[#22222E] text-[#C4C0BA] hover:text-white hover:border-[#C8A97E]/50 transition-colors"
            >
              <Eye className="w-4 h-4" />
              {showContract ? "Hide Contract" : "View Contract"}
            </button>
          )}
          <button
            onClick={handleDownloadReport}
            aria-label="Download Markdown report"
            className="flex items-center gap-2 text-sm px-3.5 py-1.5 rounded-lg border border-[#22222E] text-[#C4C0BA] hover:text-white hover:border-[#C8A97E]/50 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export .md
          </button>
          <button
            onClick={onTogglePlainEnglish}
            aria-label="Toggle plain English mode"
            aria-pressed={isPlainEnglish}
            className="flex items-center gap-2 text-sm font-medium transition-colors hover:text-white pl-2"
          >
            <span className={clsx(isPlainEnglish ? "text-[#C8A97E]" : "text-[#C4C0BA]")}>
              Plain English Mode
            </span>
            {isPlainEnglish ? (
              <ToggleRight className="w-6 h-6 text-[#C8A97E]" />
            ) : (
              <ToggleLeft className="w-6 h-6 text-[#9A9490]" />
            )}
          </button>
        </div>
      </div>

      {/* WARNINGS */}
      {warnings.length > 0 && (
        <div role="alert" className="mb-5 rounded-xl border border-[#FF8C00]/40 bg-[#FF8C00]/10 px-4 py-3 text-sm text-[#FFB866]">
          {warnings.map((w, i) => <p key={i}>⚠ {w}</p>)}
        </div>
      )}

      {/* METADATA STRIP */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="surface-glass rounded-xl px-5 py-3.5">
          <p className="text-xs uppercase tracking-widest text-[#9A9490] mb-1">Contract Type</p>
          <p className="text-base font-semibold text-white">{contractType}</p>
        </div>
        <div className="surface-glass rounded-xl px-5 py-3.5">
          <p className="text-xs uppercase tracking-widest text-[#9A9490] mb-1">Jurisdiction</p>
          <p className="text-base font-semibold text-white">{jurisdiction}</p>
        </div>
        <div className="surface-glass rounded-xl px-5 py-3.5">
          <p className="text-xs uppercase tracking-widest text-[#9A9490] mb-1">Parties</p>
          <p className="text-base font-semibold text-white truncate">
            {partiesInvolved.signerParty} vs {partiesInvolved.otherParty}
          </p>
        </div>
      </div>

      {/* SOURCE CONTRACT DRAWER (when toggled) */}
      {showContract && rawText && (
        <div className="surface-glass rounded-2xl p-5 mb-6 border border-[#C8A97E]/30">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold uppercase tracking-widest text-[#C8A97E]">
              Source Contract Text
            </h3>
            <button
              onClick={() => setShowContract(false)}
              aria-label="Close contract viewer"
              className="text-[#9A9490] hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <pre className="whitespace-pre-wrap text-sm leading-relaxed text-white/90 max-h-72 overflow-y-auto font-sans">
            {renderHighlightedText()}
          </pre>
        </div>
      )}

      {/* ANALYTICS VISUALIZATION DECK */}
      <AnimatePresence>
        {showCharts && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
          >
            <AnalyticsDeck
              vitals={vitals}
              overallScore={overallScore}
              riskLevel={riskLevel}
              clauses={clauses}
              onSelectSeverity={(sev) => {
                setActiveFilter(sev);
                setSelectedId(null);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* FULL-WIDTH MASTER-DETAIL WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Clause Selector + Executive Summary + Vitals */}
        <div className="lg:col-span-4 xl:col-span-3 space-y-5">
          {/* FILTER BAR + CLAUSE LIST */}
          <div className="surface-glass rounded-2xl p-4">
            <div className="flex flex-wrap items-center gap-1.5 pb-3 mb-3 border-b border-[#22222E]">
              {SEVERITY_FILTERS.map((filter) => (
                <button
                  key={filter}
                  onClick={() => {
                    setActiveFilter(filter);
                    setSelectedId(null);
                  }}
                  aria-label={`Filter by ${filter}`}
                  aria-pressed={activeFilter === filter}
                  className={clsx(
                    "px-3 py-1 rounded-full text-xs font-medium transition-colors border",
                    activeFilter === filter
                      ? "bg-[#C8A97E]/15 border-[#C8A97E] text-[#C8A97E]"
                      : "bg-transparent border-transparent text-[#9A9490] hover:text-white hover:bg-[#22222E]"
                  )}
                >
                  {filter} ({countFor(filter)})
                </button>
              ))}
            </div>

            <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
              {filteredClauses.map((clause, idx) => {
                const isActive = activeClause?.id === clause.id;
                return (
                  <button
                    key={clause.id}
                    type="button"
                    onClick={() => setSelectedId(clause.id)}
                    className={clsx(
                      "w-full text-left rounded-xl px-4 py-3 transition-all border",
                      isActive
                        ? "bg-[#C8A97E]/12 border-[#C8A97E]/60 text-white"
                        : "bg-[#0A0A0F]/40 border-[#22222E] text-[#D2CEC8] hover:border-[#C8A97E]/30 hover:text-white"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#9A9490]">
                        <span className={clsx("w-2 h-2 rounded-full", SEV_DOT[clause.severity] || "bg-gray-400")} />
                        {clause.severity} · {clause.category}
                      </span>
                      <span className="text-xs text-[#9A9490]">#{idx + 1}</span>
                    </div>
                    <p className="text-sm font-semibold leading-snug line-clamp-1">{clause.title}</p>
                    <p className="text-xs text-[#9A9490] mt-1 line-clamp-1">
                      {isPlainEnglish ? clause.plainEnglish : clause.originalText}
                    </p>
                  </button>
                );
              })}
              {filteredClauses.length === 0 && (
                <p className="text-center py-8 text-sm text-[#9A9490]">
                  No clauses match the selected filter.
                </p>
              )}
            </div>
          </div>

          {/* EXECUTIVE SUMMARY */}
          <div className="surface-glass rounded-2xl p-5 border-l-4 border-[#C8A97E]">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#C8A97E] mb-2 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Executive Summary
            </h3>
            <p className="text-sm leading-relaxed text-white/95">
              {isPlainEnglish ? summary.plainEnglish : summary.legal}
            </p>
          </div>

          {/* MISSING PROTECTIONS */}
          {missingProtections.length > 0 && (
            <div className="surface-glass rounded-2xl p-5">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-[#C8A97E] mb-2.5">
                Missing Protections
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-white/90">
                {missingProtections.map((m, i) => <li key={i}>{m}</li>)}
              </ul>
            </div>
          )}

          {/* CITED LEGAL SOURCES */}
          {legalSources.length > 0 && (
            <div className="surface-glass rounded-2xl p-5">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-[#C8A97E] mb-3 flex items-center gap-2">
                <Search className="w-4 h-4" />
                Cited Legal Sources (verify before relying)
              </h3>
              <div className="space-y-2">
                {legalSources.map((source, idx) => (
                  <a
                    key={idx}
                    href={source.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start gap-2.5 group p-2 rounded-lg hover:bg-white/[0.03] transition-colors"
                  >
                    <ExternalLink className="w-4 h-4 text-[#C8A97E] mt-0.5 shrink-0" />
                    <span className="text-sm text-white group-hover:text-[#C8A97E] transition-colors truncate">
                      {source.title}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Active Clause Inspector */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-5">
          {activeClause && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-[#C4C0BA]">
                  Clause {activeIdx + 1} of {filteredClauses.length}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={activeIdx <= 0}
                    onClick={() => setSelectedId(filteredClauses[activeIdx - 1]?.id)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#22222E] text-sm text-[#C4C0BA] hover:text-white disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" /> Prev
                  </button>
                  <button
                    type="button"
                    disabled={activeIdx >= filteredClauses.length - 1}
                    onClick={() => setSelectedId(filteredClauses[activeIdx + 1]?.id)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#22222E] text-sm text-[#C4C0BA] hover:text-white disabled:opacity-40"
                  >
                    Next <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeClause.id}
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                >
                  <ClauseCard
                    clause={activeClause}
                    isPlainEnglish={isPlainEnglish}
                    onLocate={rawText ? handleLocate : undefined}
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      {/* DISCLAIMER */}
      <p className="mt-8 text-sm text-[#9A9490] text-center">{disclaimer}</p>
    </div>
  );
}
