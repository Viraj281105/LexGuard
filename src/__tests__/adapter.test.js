import { describe, it, expect } from 'vitest';
import { toUiResult, mapCategory } from '../lib/adapter.js';

const api = {
  contract_type: 'Employment',
  parties: { signer: 'Employee', counterparty: 'Acme' },
  jurisdiction: null,
  overall_score: 20,
  risk_level: 'critical',
  vitals: { financial_risk: 1, privacy_exposure: 2, power_balance: 3, exit_freedom: 4, ip_ownership_risk: 5 },
  summary: { legal: 'l', plain_english: 'p' },
  clauses: [
    { id: 'clause_01', title: 'T', category: 'non_compete', severity: 'critical', quote: 'q'.repeat(12),
      legal_explanation: 'e', plain_english: 'p', is_industry_standard: false, confidence: 0.9,
      courtroom: null, consequences: [], redline: null },
    { id: 'clause_02', title: 'U', category: 'weird_new', severity: 'low', quote: 'z'.repeat(12),
      legal_explanation: 'e', plain_english: 'p', is_industry_standard: true, confidence: 0.5 },
  ],
  warnings: ['w'],
  disclaimer: 'not legal advice',
};

describe('adapter', () => {
  it('maps fields and counts severities', () => {
    const r = toUiResult(api);
    expect(r.partiesInvolved.signerParty).toBe('Employee');
    expect(r.vitals.ipOwnershipRisk).toBe(5);
    expect(r.criticalCount).toBe(1);
    expect(r.lowCount).toBe(1);
    expect(r.totalClauses).toBe(2);
    expect(r.jurisdiction).toBe('Unknown');
    expect(r.clauses[0].originalText).toBe('q'.repeat(12));
  });
  it('gives safe defaults for missing courtroom/redline', () => {
    const c = toUiResult(api).clauses[0];
    expect(c.courtroom).toEqual({ prosecution: '', defense: '', verdict: '' });
    expect(c.negotiationPunch.suggested).toBe('');
  });
  it('maps categories with General fallback', () => {
    expect(mapCategory('ip_assignment')).toBe('IP');
    expect(mapCategory('weird_new')).toBe('General');
  });
});
