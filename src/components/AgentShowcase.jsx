/** Interactive showcase on LandingPage: Benchmark chart, Live Redline previewer, and Agent/MCP/CLI Install Hub. */
import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from "recharts";
import {
  Terminal,
  Cpu,
  FileCode2,
  Globe,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  GitCompare,
  FileCheck2,
  ScanText,
} from "lucide-react";

const REPO = "https://github.com/Viraj281105/LexGuard";

const BENCHMARK_DATA = [
  { metric: "Quote Verification", score: 100, color: "#00C851" },
  { metric: "Precision", score: 95.0, color: "#C8A97E" },
  { metric: "Recall", score: 93.9, color: "#C8A97E" },
  { metric: "Risk Level Accuracy", score: 93.3, color: "#4EDE9F" },
];

const REDLINE_DEMOS = [
  {
    id: "ip",
    label: "IP Grab",
    severity: "CRITICAL",
    theirs: "Employee assigns all inventions conceived during employment, including on personal time with personal equipment, even if unrelated to Company's business.",
    yours: "Employee assigns only inventions created using Company equipment, time, or confidential information, or directly relating to Company's active R&D.",
    why: "Protects weekend & open-source side projects under California Labor Code §2870 norms.",
  },
  {
    id: "pay",
    label: "Unilateral Pay Cut",
    severity: "CRITICAL",
    theirs: "Company may modify base salary, bonus, and equity vesting at any time with 30 days' notice; continued work waives constructive termination.",
    yours: "Any reduction in base salary or vested equity requires mutual written consent signed by both Employee and Company.",
    why: "Prevents silent pay cuts without triggering severance or constructive dismissal protections.",
  },
  {
    id: "disparage",
    label: "Perpetual Gag",
    severity: "HIGH",
    theirs: "Employee shall never for the remainder of natural life make any critical statement about Company, subject to $50,000 liquidated damages per incident.",
    yours: "Mutual non-disparagement excluding truthful statements required by law, government agencies, or protected labor rights.",
    why: "Removes punitive liquidated damages and preserves NLRA / whistleblower protections.",
  },
];

const INSTALL_TABS = [
  {
    key: "skill",
    label: "Agent Skill (SKILL.md)",
    icon: FileCode2,
    desc: "Drop into Antigravity, Claude Code, or Gemini CLI skills directory for autonomous contract review.",
    code: `# 1. Install the Python engine
git clone ${REPO}.git
cd LexGuard/core
python -m venv .venv && .venv/Scripts/activate
pip install -e ".[groq,pdf,docx,ocr]"

# 2. Copy core/skills/lexguard/ into your agent's skills folder
# Includes SKILL.md, scripts/analyze.py, references/schema.json & playbooks/standard.yaml`,
    linkLabel: "View SKILL.md on GitHub",
    linkHref: `${REPO}/blob/main/core/skills/lexguard/SKILL.md`,
  },
  {
    key: "mcp",
    label: "MCP Server",
    icon: Cpu,
    desc: "Exposes analyze_contract, analyze_contract_file, and diff_contracts over stdio to any MCP client.",
    code: `{
  "mcpServers": {
    "lexguard": {
      "command": "D:/Projects/LexGuard/core/.venv/Scripts/lexguard-mcp.exe",
      "env": { "GROQ_API_KEY": "gsk_your_key_here" }
    }
  }
}`,
    linkLabel: "View MCP Setup Guide",
    linkHref: `${REPO}/blob/main/docs/AGENTS.md`,
  },
  {
    key: "cli",
    label: "CLI & CI Gate",
    icon: Terminal,
    desc: "Returns exit code 0 (low/med), 1 (high / playbook violation), or 2 (critical) for CI pipelines.",
    code: `# Analyze with policy playbook
lexguard analyze contract.pdf --playbook standard --format md

# Compare two drafts (spot sneaky changes)
lexguard diff v1.docx v2.docx --playbook standard --format md

# Export versioned JSON Schema (lexguard.analysis/1.0)
lexguard schema > schema.json`,
    linkLabel: "View CLI Source",
    linkHref: `${REPO}/blob/main/core/src/lexguard/cli.py`,
  },
  {
    key: "api",
    label: "Local HTTP API",
    icon: Globe,
    desc: "FastAPI server on 127.0.0.1:18473 with X-API-Key auth, rate limiting, and zero data persistence.",
    code: `# Start API (:18473) + UI (:18474) together
npm run dev:all

# Analyze via REST
curl -X POST http://127.0.0.1:18473/v1/analyze \\
  -H "Content-Type: application/json" \\
  -d '{"text": "..."}'`,
    linkLabel: "View OpenAPI / FastAPI Source",
    linkHref: `${REPO}/blob/main/core/src/lexguard/api.py`,
  },
];

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "100% Verbatim Quote Grounding",
    desc: "Every flagged clause is substring-verified against the source text with Unicode-hyphen normalization; unverified claims are dropped.",
  },
  {
    icon: FileCheck2,
    title: "Deterministic Policy Playbooks",
    desc: "Enforce YAML/JSON rules (forbid, require, max_severity) with zero extra LLM calls via --playbook standard.",
  },
  {
    icon: GitCompare,
    title: "Contract-vs-Contract Diff",
    desc: "Run lexguard diff v1.pdf v2.pdf to catch newly added risks, removed protections, and score drops.",
  },
  {
    icon: ScanText,
    title: "Local OCR & Multi-Format",
    desc: "Reads TXT, DOCX, PDF, and falls back to local RapidOCR for scanned image-only PDFs with zero cloud storage.",
  },
];

export default function AgentShowcase() {
  const [activeRedline, setActiveRedline] = useState("ip");
  const [activeTab, setActiveTab] = useState("skill");
  const [copied, setCopied] = useState(false);

  const currentRedline = REDLINE_DEMOS.find((r) => r.id === activeRedline) || REDLINE_DEMOS[0];
  const currentTab = INSTALL_TABS.find((t) => t.key === activeTab) || INSTALL_TABS[0];

  const handleCopy = () => {
    navigator.clipboard?.writeText(currentTab.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="w-full">
      {/* ARCHITECTURE & CORE CAPABILITIES */}
      <section className="landing-section" id="capabilities">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C8A97E]">
            Built for Humans & AI Agents
          </span>
          <h2 className="landing-section-title font-display mt-3 mb-4">
            One verified engine. Four ways to run it.
          </h2>
          <p className="max-w-3xl mx-auto text-base sm:text-lg" style={{ color: "var(--color-text-muted)" }}>
            LexGuard separates its Pydantic-validated Python core from thin adapters so the exact same quote-verified analysis works in your browser, terminal, or AI coding agent.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 mb-14">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ delay: i * 0.08, duration: 0.45 }}
              whileHover={{ y: -6, scale: 1.01 }}
              className="surface-glass rounded-2xl p-6 flex flex-col gap-3"
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: "var(--color-elevated)", border: "1px solid var(--color-border)" }}
              >
                <f.icon className="w-5 h-5" style={{ color: "var(--color-brand)" }} />
              </div>
              <h3 className="text-lg font-semibold" style={{ color: "var(--color-text-primary)" }}>
                {f.title}
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--color-text-muted)" }}>
                {f.desc}
              </p>
            </motion.div>
          ))}
        </div>

        {/* LIVE BENCHMARK CHART + INTERACTIVE REDLINE PREVIEW */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* LEFT: 15-Contract Benchmark Chart */}
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-5 surface-glass rounded-2xl p-6 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: "var(--color-brand)" }}>
                  15-Contract Live Eval
                </span>
                <span className="text-xs font-mono" style={{ color: "var(--color-text-muted)" }}>
                  openai/gpt-oss-120b
                </span>
              </div>
              <h3 className="text-xl font-semibold mb-1" style={{ color: "var(--color-text-primary)" }}>
                Measured Accuracy, Not Guesswork
              </h3>
              <p className="text-sm mb-4" style={{ color: "var(--color-text-muted)" }}>
                Tested across Employment, NDA, SaaS, DPA, Freelance, Lease, Vendor & Prompt-Injection contracts.
              </p>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={BENCHMARK_DATA} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 4 }}>
                  <XAxis type="number" domain={[0, 100]} hide />
                  <YAxis
                    type="category"
                    dataKey="metric"
                    width={132}
                    tick={{ fill: "var(--color-text-muted)", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(v) => [`${v}%`, "Score"]}
                    contentStyle={{
                      background: "var(--color-surface)",
                      borderColor: "var(--color-border)",
                      color: "var(--color-text-primary)",
                      borderRadius: 8,
                    }}
                  />
                  <Bar dataKey="score" radius={[0, 8, 8, 0]} barSize={18}>
                    {BENCHMARK_DATA.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* RIGHT: Interactive Redline Previewer */}
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-7 surface-glass rounded-2xl p-6 flex flex-col justify-between"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <span className="text-xs font-semibold uppercase tracking-widest flex items-center gap-1.5" style={{ color: "var(--color-brand)" }}>
                  <Sparkles className="w-4 h-4" /> Interactive Counter-Clause Preview
                </span>
                <div className="flex gap-2">
                  {REDLINE_DEMOS.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setActiveRedline(r.id)}
                      className="px-3 py-1 rounded-full text-xs font-medium border transition-colors"
                      style={{
                        borderColor: activeRedline === r.id ? "var(--color-brand)" : "var(--color-border)",
                        background: activeRedline === r.id ? "rgba(200,169,126,0.14)" : "transparent",
                        color: activeRedline === r.id ? "var(--color-brand)" : "var(--color-text-muted)",
                      }}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={currentRedline.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="grid grid-cols-1 md:grid-cols-2 gap-4"
                >
                  <div
                    className="rounded-xl p-4 border-l-4 border-[#FF3B3B]"
                    style={{ background: "var(--color-elevated)" }}
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-[#FF3B3B] mb-2">
                      Their Trap ({currentRedline.severity})
                    </p>
                    <p className="text-sm leading-relaxed" style={{ color: "var(--color-text-primary)" }}>
                      {currentRedline.theirs}
                    </p>
                  </div>
                  <div
                    className="rounded-xl p-4 border-l-4 border-[#00C851]"
                    style={{ background: "var(--color-elevated)" }}
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-[#00C851] mb-2">
                      LexGuard Counter-Clause
                    </p>
                    <p className="text-sm leading-relaxed" style={{ color: "var(--color-text-primary)" }}>
                      {currentRedline.yours}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            <p className="text-xs mt-4 pt-3 border-t" style={{ color: "var(--color-text-muted)", borderColor: "var(--color-border)" }}>
              <strong>Why this works:</strong> {currentRedline.why}
            </p>
          </motion.div>
        </div>
      </section>

      {/* AGENT, SKILL, MCP & DOWNLOAD HUB */}
      <section className="landing-section" id="install">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10"
        >
          <span className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: "var(--color-brand)" }}>
            Skill · MCP · CLI · REST API
          </span>
          <h2 className="landing-section-title font-display mt-3 mb-3">
            Plug LexGuard into any AI agent.
          </h2>
          <p className="max-w-2xl mx-auto text-base" style={{ color: "var(--color-text-muted)" }}>
            Runs 100% locally with zero cloud storage. Install once and call from Antigravity, Claude Code, Gemini CLI, Cursor, or your CI pipeline.
          </p>
        </motion.div>

        <div className="surface-glass rounded-2xl p-6 sm:p-8 max-w-5xl mx-auto">
          <div className="flex flex-wrap gap-2 pb-4 mb-5 border-b" style={{ borderColor: "var(--color-border)" }}>
            {INSTALL_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition-colors"
                  style={{
                    borderColor: active ? "var(--color-brand)" : "var(--color-border)",
                    background: active ? "rgba(200,169,126,0.14)" : "var(--color-elevated)",
                    color: active ? "var(--color-brand)" : "var(--color-text-muted)",
                  }}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentTab.key}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <p className="text-sm mb-4" style={{ color: "var(--color-text-muted)" }}>
                {currentTab.desc}
              </p>
              <div className="relative rounded-xl p-4 font-mono text-xs sm:text-sm overflow-x-auto border" style={{ background: "var(--color-elevated)", borderColor: "var(--color-border)", color: "var(--color-text-primary)" }}>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border transition-colors"
                  style={{ background: "var(--color-surface)", borderColor: "var(--color-border)", color: "var(--color-text-primary)" }}
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#00C851]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </button>
                <pre className="whitespace-pre pr-20">{currentTab.code}</pre>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Direct Links & Downloads Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 mt-6 pt-5 border-t text-sm" style={{ borderColor: "var(--color-border)" }}>
            <div className="flex flex-wrap gap-4">
              <a
                href={currentTab.linkHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 font-medium hover:underline"
                style={{ color: "var(--color-brand)" }}
              >
                <ExternalLink className="w-4 h-4" /> {currentTab.linkLabel}
              </a>
              <a
                href={`${REPO}/blob/main/core/skills/lexguard/references/schema.json`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 hover:underline"
                style={{ color: "var(--color-text-muted)" }}
              >
                <ExternalLink className="w-3.5 h-3.5" /> JSON Schema (v1.0)
              </a>
              <a
                href={`${REPO}/blob/main/core/skills/lexguard/references/playbooks/standard.yaml`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 hover:underline"
                style={{ color: "var(--color-text-muted)" }}
              >
                <ExternalLink className="w-3.5 h-3.5" /> Standard Playbook (.yaml)
              </a>
            </div>
            <a
              href={`${REPO}/archive/refs/heads/main.zip`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-lg text-xs font-semibold border transition-colors"
              style={{ borderColor: "var(--color-brand)", color: "var(--color-brand)" }}
            >
              Download Source (.zip)
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
