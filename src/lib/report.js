// src/lib/report.js — renders the UI analysis result as a downloadable Markdown report.

const ICON = { critical: '🔴', high: '🟠', medium: '🟡', low: '🟢' };

/**
 * Formats an analysis result (UI shape) as Markdown.
 * @param {object} r
 * @param {string} [fileName]
 * @returns {string}
 */
export function toMarkdownReport(r, fileName = 'Contract') {
  const icon = ICON[r.riskLevel] || '⚪';
  const lines = [
    `# LexGuard Contract Risk Report — ${r.contractType || 'Contract'}`,
    `**File:** ${fileName}  `,
    `**Overall:** ${icon} ${String(r.riskLevel || '').toUpperCase()} (safety score ${r.overallScore}/100) · Signer: ${r.partiesInvolved?.signerParty || 'Signer'} · Counterparty: ${r.partiesInvolved?.otherParty || 'Counterparty'} · Jurisdiction: ${r.jurisdiction || 'Unknown'}`,
    '',
    '## Summary',
    r.summary?.plainEnglish || r.summary?.legal || '',
    '',
    '## Risk Vitals (higher = riskier)',
    `- Financial Risk: ${r.vitals?.financialRisk ?? 0}`,
    `- Privacy Exposure: ${r.vitals?.privacyExposure ?? 0}`,
    `- Power Balance: ${r.vitals?.powerBalance ?? 0}`,
    `- Exit Freedom: ${r.vitals?.exitFreedom ?? 0}`,
    `- IP Ownership Risk: ${r.vitals?.ipOwnershipRisk ?? 0}`,
    '',
    `## Flagged Clauses (${(r.clauses || []).length})`,
  ];

  for (const c of r.clauses || []) {
    lines.push(
      `### ${ICON[c.severity] || '⚪'} ${c.title} — ${c.severity} (${c.category})`,
      `> ${c.originalText}`,
      '',
      c.plainEnglish || c.legalExplanation || '',
    );
    if (c.negotiationPunch?.suggested) {
      lines.push('', `**Suggested redline:** ${c.negotiationPunch.suggested}`);
      if (c.negotiationPunch.reasoning) {
        lines.push(`*Why:* ${c.negotiationPunch.reasoning}`);
      }
    }
    lines.push('');
  }

  if (r.missingProtections?.length) {
    lines.push('## Missing Protections', ...r.missingProtections.map((m) => `- ${m}`), '');
  }
  if (r.warnings?.length) {
    lines.push('## Warnings', ...r.warnings.map((w) => `- ${w}`), '');
  }
  lines.push('---', `_${r.disclaimer || 'Automated analysis for information only. Not legal advice.'}_`);
  return lines.join('\n');
}
