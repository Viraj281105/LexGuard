/** Full-width responsive data visualization deck (Radar, Donut, Category Bars, Safety Gauge). */
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { ShieldAlert, ShieldCheck, Activity, Layers } from "lucide-react";

const SEV_COLORS = {
  Critical: "#FF3B3B",
  High: "#FF8C00",
  Medium: "#FFD700",
  Low: "#00C851",
};

const cardVariants = {
  hidden: { opacity: 0, y: 18, scale: 0.98 },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { delay: i * 0.08, duration: 0.4, ease: [0.22, 1, 0.36, 1] },
  }),
};

function AnimatedNumber({ value }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let frame;
    const start = performance.now();
    const duration = 700;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(eased * value));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{display}</>;
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="rounded-lg px-3 py-2 text-xs shadow-lg border"
      style={{
        background: "var(--color-surface)",
        borderColor: "var(--color-border)",
        color: "var(--color-text-primary)",
      }}
    >
      <p className="font-semibold mb-1">{label || payload[0].name}</p>
      {payload.map((p, idx) => (
        <p key={idx} style={{ color: p.color || "var(--color-brand)" }}>
          {p.name}: <span className="font-bold">{p.value}</span>
        </p>
      ))}
    </div>
  );
};

export default function AnalyticsDeck({
  vitals = {},
  overallScore = 0,
  riskLevel = "medium",
  clauses = [],
  onSelectSeverity,
}) {
  const radarData = [
    { axis: "Financial", score: vitals.financialRisk ?? 0, baseline: 35 },
    { axis: "Privacy", score: vitals.privacyExposure ?? 0, baseline: 35 },
    { axis: "Power", score: vitals.powerBalance ?? 0, baseline: 35 },
    { axis: "Exit", score: vitals.exitFreedom ?? 0, baseline: 35 },
    { axis: "IP Risk", score: vitals.ipOwnershipRisk ?? 0, baseline: 35 },
  ];

  const sevCounts = ["Critical", "High", "Medium", "Low"]
    .map((name) => ({
      name,
      value: clauses.filter((c) => c.severity?.toLowerCase() === name.toLowerCase()).length,
      color: SEV_COLORS[name],
    }))
    .filter((d) => d.value > 0);

  const catMap = {};
  for (const c of clauses) {
    const k = c.category || "General";
    catMap[k] = (catMap[k] || 0) + 1;
  }
  const catData = Object.entries(catMap)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const standardCount = clauses.filter((c) => c.isIndustryStandard).length;
  const nonStandardCount = clauses.length - standardCount;
  const standardPct = clauses.length ? Math.round((standardCount / clauses.length) * 100) : 100;

  const scoreColor =
    riskLevel === "critical" ? "#FF3B3B"
      : riskLevel === "high" ? "#FF8C00"
      : riskLevel === "medium" ? "#FFD700"
      : "#00C851";

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (Math.max(0, Math.min(100, overallScore)) / 100) * circumference;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
      {/* 1. ANIMATED SAFETY GAUGE + STANDARD RATIO */}
      <motion.div
        custom={0}
        initial="hidden"
        animate="visible"
        variants={cardVariants}
        whileHover={{ y: -2 }}
        className="surface-glass rounded-2xl p-5 flex flex-col justify-between"
      >
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#9A9490] flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-[#C8A97E]" />
            Safety Index
          </span>
          <span
            className="text-xs font-bold uppercase px-2.5 py-0.5 rounded-full"
            style={{ backgroundColor: `${scoreColor}22`, color: scoreColor }}
          >
            {riskLevel}
          </span>
        </div>

        <div className="flex items-center gap-5 my-2">
          <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
            <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke="var(--color-border)"
                strokeWidth="8"
              />
              <motion.circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={scoreColor}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: strokeOffset }}
                transition={{ duration: 1, ease: "easeOut" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold" style={{ color: scoreColor }}>
                <AnimatedNumber value={overallScore} />
              </span>
              <span className="text-[11px] text-[#9A9490]">/ 100</span>
            </div>
          </div>

          <div className="flex-1 space-y-2.5 text-xs">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-[#9A9490]">Non-Standard</span>
                <span className="font-semibold text-[#FF3B3B]">{nonStandardCount}</span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--color-elevated)" }}>
                <motion.div
                  className="h-full rounded-full bg-[#FF3B3B]"
                  initial={{ width: 0 }}
                  animate={{ width: `${100 - standardPct}%` }}
                  transition={{ duration: 0.8, delay: 0.2 }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-[#9A9490] flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00C851]" /> Standard
                </span>
                <span className="font-semibold text-[#00C851]">{standardCount}</span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--color-elevated)" }}>
                <motion.div
                  className="h-full rounded-full bg-[#00C851]"
                  initial={{ width: 0 }}
                  animate={{ width: `${standardPct}%` }}
                  transition={{ duration: 0.8, delay: 0.3 }}
                />
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* 2. 5-AXIS RISK RADAR VS MARKET BASELINE */}
      <motion.div
        custom={1}
        initial="hidden"
        animate="visible"
        variants={cardVariants}
        whileHover={{ y: -2 }}
        className="surface-glass rounded-2xl p-5"
      >
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#9A9490] flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-[#C8A97E]" />
            Risk Radar vs Market
          </span>
        </div>
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
              <PolarGrid stroke="var(--color-border)" />
              <PolarAngleAxis
                dataKey="axis"
                tick={{ fill: "var(--color-text-muted)", fontSize: 11 }}
              />
              <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
              <Radar
                name="Fair Baseline"
                dataKey="baseline"
                stroke="#00C851"
                fill="#00C851"
                fillOpacity={0.12}
                strokeWidth={1.5}
              />
              <Radar
                name="This Contract"
                dataKey="score"
                stroke={scoreColor}
                fill={scoreColor}
                fillOpacity={0.32}
                strokeWidth={2}
              />
              <Tooltip content={<CustomTooltip />} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* 3. SEVERITY DONUT (CLICK TO FILTER) */}
      <motion.div
        custom={2}
        initial="hidden"
        animate="visible"
        variants={cardVariants}
        whileHover={{ y: -2 }}
        className="surface-glass rounded-2xl p-5"
      >
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#9A9490]">
            Severity Mix
          </span>
          <span className="text-xs text-[#9A9490]">Click slice to filter</span>
        </div>
        <div className="flex items-center gap-2 h-44">
          <div className="w-1/2 h-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sevCounts.length ? sevCounts : [{ name: "None", value: 1, color: "#9A9490" }]}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="55%"
                  outerRadius="85%"
                  paddingAngle={3}
                  onClick={(entry) => onSelectSeverity && entry?.name !== "None" && onSelectSeverity(entry.name)}
                  className="cursor-pointer outline-none"
                >
                  {(sevCounts.length ? sevCounts : [{ name: "None", value: 1, color: "#9A9490" }]).map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} stroke="transparent" />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="w-1/2 space-y-2 text-xs">
            {sevCounts.map((s) => (
              <button
                key={s.name}
                type="button"
                onClick={() => onSelectSeverity && onSelectSeverity(s.name)}
                className="w-full flex items-center justify-between px-2 py-1 rounded hover:bg-black/10 transition-colors"
              >
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                  <span>{s.name}</span>
                </span>
                <span className="font-bold">{s.value}</span>
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* 4. CATEGORY EXPOSURE BAR CHART */}
      <motion.div
        custom={3}
        initial="hidden"
        animate="visible"
        variants={cardVariants}
        whileHover={{ y: -2 }}
        className="surface-glass rounded-2xl p-5"
      >
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#9A9490] flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-[#C8A97E]" />
            Clause Categories
          </span>
        </div>
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={catData} layout="vertical" margin={{ top: 6, right: 16, left: 0, bottom: 0 }}>
              <XAxis type="number" allowDecimals={false} hide />
              <YAxis
                type="category"
                dataKey="name"
                width={84}
                tick={{ fill: "var(--color-text-muted)", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" name="Clauses" fill="var(--color-brand)" radius={[0, 6, 6, 0]} barSize={14} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>
    </div>
  );
}
