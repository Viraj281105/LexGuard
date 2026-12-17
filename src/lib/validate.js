// src/lib/validate.js — Defensive normalisation of model output.
// Gemini output is untrusted: clamp numbers, default missing fields, recompute counts.

const SEVERITIES = ['critical', 'high', 'medium', 'low'];
const VITAL_KEYS = ['financialRisk', 'privacyExposure', 'powerBalance', 'exitFreedom', 'ipOwnershipRisk'];

const str = (v, d = '') => (typeof v === 'string' ? v : d);
const num = (v, d = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : d;
};
const sev = (v, d = 'medium') => (SEVERITIES.includes(v) ? v : d);

/** Extracts the first balanced top-level JSON object from text (handles fences and chatter). */
export function extractJson(text) {
  if (typeof text !== 'string') throw new Error('Empty response');
  try {
    return JSON.parse(text);
  } catch {
    /* fall through to scan */
  }
  const start = text.indexOf('{');
  if (start === -1) throw new Error('No JSON object found');
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return JSON.parse(text.slice(start, i + 1));
  }
  throw new Error('Unterminated JSON object');
}

/**
 * Normalises a raw analysis object into the shape the UI expects.
 * @throws {Error} if the object has no usable clauses array.
 */
export function normalizeAnalysis(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.clauses)) {
    throw new Error('LexGuard received an incomplete analysis. Please try again.');
  }

  const clauses = raw.clauses
    .filter((c) => c && typeof c === 'object')
    .map((c, i) => {
      const severity = sev(c.severity);
      const np = c.negotiationPunch;
      return {
        id: str(c.id, `clause_${String(i + 1).padStart(2, '0')}`),
        title: str(c.title, 'Untitled clause'),
        category: str(c.category, 'General'),
        severity,
        originalText: str(c.originalText),
        legalExplanation: str(c.legalExplanation),
        plainEnglish: str(c.plainEnglish),
        isIndustryStandard: Boolean(c.isIndustryStandard),
        courtroom: {
          prosecution: str(c.courtroom?.prosecution),
          defense: str(c.courtroom?.defense),
          verdict: str(c.courtroom?.verdict),
        },
        consequences: Array.isArray(c.consequences)
          ? c.consequences
              .filter((x) => x && typeof x === 'object')
              .map((x) => ({ scenario: str(x.scenario), outcome: str(x.outcome), severity: sev(x.severity, severity) }))
          : [],
        negotiationPunch:
          np && typeof np === 'object'
            ? { original: str(np.original), suggested: str(np.suggested), reasoning: str(np.reasoning) }
            : null,
      };
    });

  const count = (s) => clauses.filter((c) => c.severity === s).length;
  const vitals = {};
  for (const k of VITAL_KEYS) vitals[k] = num(raw.vitals?.[k]);

  return {
    contractType: str(raw.contractType, 'Other'),
    partiesInvolved: {
      signerParty: str(raw.partiesInvolved?.signerParty, 'Signer'),
      otherParty: str(raw.partiesInvolved?.otherParty, 'Other party'),
    },
    jurisdiction: str(raw.jurisdiction, 'Not specified'),
    overallScore: num(raw.overallScore, 50),
    riskLevel: sev(raw.riskLevel),
    vitals,
    summary: { legal: str(raw.summary?.legal), plainEnglish: str(raw.summary?.plainEnglish) },
    totalClauses: clauses.length,
    criticalCount: count('critical'),
    highCount: count('high'),
    mediumCount: count('medium'),
    lowCount: count('low'),
    clauses,
    legalSources: [],
  };
}
