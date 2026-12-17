import { describe, it, expect } from 'vitest';
import { toMarkdownReport } from '../lib/report.js';

describe('toMarkdownReport', () => {
  it('renders summary, clauses, redlines, and disclaimer', () => {
    const md = toMarkdownReport({
      contractType: 'NDA',
      partiesInvolved: { signerParty: 'Alice', otherParty: 'Acme' },
      jurisdiction: 'Delaware',
      overallScore: 22,
      riskLevel: 'critical',
      vitals: { financialRisk: 80, privacyExposure: 60, powerBalance: 90, exitFreedom: 50, ipOwnershipRisk: 70 },
      summary: { legal: 'Legal summary', plainEnglish: 'Plain summary' },
      clauses: [{
        id: 'clause_01',
        title: 'IP Grab',
        category: 'IP',
        severity: 'critical',
        originalText: 'All inventions belong to Acme.',
        plainEnglish: 'They own everything you build.',
        negotiationPunch: { original: 'All', suggested: 'Only work-related', reasoning: 'Fairness' },
      }],
      missingProtections: ['Severance'],
      warnings: ['1 clause dropped'],
      disclaimer: 'Not legal advice.',
    }, 'nda.pdf');

    expect(md).toContain('# LexGuard Contract Risk Report — NDA');
    expect(md).toContain('**File:** nda.pdf');
    expect(md).toContain('> All inventions belong to Acme.');
    expect(md).toContain('**Suggested redline:** Only work-related');
    expect(md).toContain('- Severance');
    expect(md).toContain('_Not legal advice._');
  });
});
