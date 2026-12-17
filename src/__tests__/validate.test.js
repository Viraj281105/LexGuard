import { describe, it, expect } from 'vitest';
import { extractJson, normalizeAnalysis } from '../lib/validate.js';
import { DEMO_RESULT } from '../constants/demo.js';

describe('extractJson', () => {
  it('parses plain JSON', () => expect(extractJson('{"a":1}')).toEqual({ a: 1 }));
  it('strips fences and chatter', () => expect(extractJson('Here:\n```json\n{"a":{"b":"}"}}\n```\nbye')).toEqual({ a: { b: '}' } }));
  it('throws without an object', () => expect(() => extractJson('nope')).toThrow());
  it('throws on unterminated JSON', () => expect(() => extractJson('{"a":')).toThrow());
});

describe('normalizeAnalysis', () => {
  it('rejects output without clauses', () => expect(() => normalizeAnalysis({})).toThrow(/incomplete/));
  it('fills defaults, clamps scores and recomputes counts', () => {
    const r = normalizeAnalysis({ overallScore: 900, vitals: { financialRisk: -5 }, clauses: [{ severity: 'critical' }, { severity: 'bogus' }, null] });
    expect(r.overallScore).toBe(100);
    expect(r.vitals.financialRisk).toBe(0);
    expect(r.totalClauses).toBe(2);
    expect(r.criticalCount).toBe(1);
    expect(r.mediumCount).toBe(1);
    expect(r.clauses[0].courtroom.prosecution).toBe('');
    expect(r.clauses[0].negotiationPunch).toBeNull();
  });
  it('keeps the demo result structurally intact', () => {
    const r = normalizeAnalysis(DEMO_RESULT);
    expect(r.clauses.length).toBe(DEMO_RESULT.clauses.length);
    expect(r.clauses[0].title).toBe(DEMO_RESULT.clauses[0].title);
  });
});
