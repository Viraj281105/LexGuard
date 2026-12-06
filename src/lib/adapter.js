// src/lib/adapter.js — maps backend `lexguard.analysis/1.0` (snake_case) to the UI shape.

const CATEGORY_MAP = {
  ip_assignment: 'IP',
  non_compete: 'NonCompete',
  non_solicit: 'NonCompete',
  exclusivity: 'NonCompete',
  arbitration: 'Arbitration',
  class_action_waiver: 'Arbitration',
  dispute_venue: 'Arbitration',
  governing_law: 'General',
  data_privacy: 'Privacy',
  monitoring_surveillance: 'Privacy',
  confidentiality: 'Privacy',
  termination: 'Termination',
  auto_renewal: 'Termination',
  payment_terms: 'Financial',
  penalties_liquidated_damages: 'Financial',
  compensation_benefits: 'Financial',
  unilateral_amendment: 'Financial',
  liability_cap: 'Liability',
  indemnity: 'Liability',
  warranty_disclaimer: 'Liability',
};

export function mapCategory(cat) {
  return CATEGORY_MAP[cat] || 'General';
}

function mapClause(c) {
  return {
    id: c.id,
    title: c.title,
    category: mapCategory(c.category),
    severity: c.severity,
    originalText: c.quote,
    legalExplanation: c.legal_explanation,
    plainEnglish: c.plain_english,
    isIndustryStandard: !!c.is_industry_standard,
    confidence: c.confidence,
    courtroom: c.courtroom || { prosecution: '', defense: '', verdict: '' },
    consequences: (c.consequences || []).map((con) => ({
      scenario: con.scenario,
      outcome: con.outcome,
      severity: con.severity || c.severity,
    })),
    negotiationPunch: c.redline
      ? { original: c.redline.original, suggested: c.redline.suggested, reasoning: c.redline.reasoning }
      : { original: c.quote, suggested: '', reasoning: '' },
  };
}

/** @param {object} a - Analysis JSON from the API */
export function toUiResult(a) {
  const clauses = (a.clauses || []).map(mapClause);
  const count = (s) => clauses.filter((c) => c.severity === s).length;
  return {
    contractType: a.contract_type,
    partiesInvolved: { signerParty: a.parties?.signer, otherParty: a.parties?.counterparty },
    jurisdiction: a.jurisdiction || 'Unknown',
    overallScore: a.overall_score,
    riskLevel: a.risk_level,
    vitals: {
      financialRisk: a.vitals.financial_risk,
      privacyExposure: a.vitals.privacy_exposure,
      powerBalance: a.vitals.power_balance,
      exitFreedom: a.vitals.exit_freedom,
      ipOwnershipRisk: a.vitals.ip_ownership_risk,
    },
    summary: { legal: a.summary.legal, plainEnglish: a.summary.plain_english },
    totalClauses: clauses.length,
    criticalCount: count('critical'),
    highCount: count('high'),
    mediumCount: count('medium'),
    lowCount: count('low'),
    legalSources: a.legal_sources || [],
    missingProtections: a.missing_protections || [],
    warnings: a.warnings || [],
    disclaimer: a.disclaimer,
    clauses,
  };
}
