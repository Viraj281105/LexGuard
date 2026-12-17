// src/lib/ai.js — calls the LexGuard backend. No model key lives in the browser.
import { toUiResult } from './adapter.js';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:18473').replace(/\/$/, '');
const API_KEY = import.meta.env.VITE_API_KEY || ''; // revocable, rate-limited client key (not the model key)
const TIMEOUT_MS = 120000;

const STAGES = [
  'Document Parsing',
  'Clause Extraction',
  'Adversarial Classification',
  'Consequence Simulation',
  'Risk Scoring',
  'Negotiation Intelligence',
  'Plain English Translation',
];

const FRIENDLY = {
  empty_text: 'The document has no readable text.',
  scanned_document: 'This looks like a scanned PDF. Please upload a text version.',
  encrypted_document: 'This file is password-protected.',
  too_long: 'This contract is too long to analyse.',
  rate_limited: 'Too many requests. Please wait a minute and retry.',
  unauthorized: 'The app is not authorised to reach the analysis service.',
  model_invalid_output: 'The analysis failed to produce a valid result. Please retry.',
};

/**
 * @param {string} text
 * @param {(stage:number,label:string)=>void} onStageUpdate
 */
export async function analyzeContract(text, onStageUpdate = () => {}) {
  if (!text || text.trim().length < 50) throw new Error('Contract text is too short to analyse.');

  let stage = 0;
  onStageUpdate(stage, STAGES[stage]);
  const timer = setInterval(() => {
    if (stage < STAGES.length - 1) { stage += 1; onStageUpdate(stage, STAGES[stage]); }
  }, 2500);
  const ctrl = new AbortController();
  const abort = setTimeout(() => ctrl.abort(), TIMEOUT_MS);

  try {
    let res;
    try {
      res = await fetch(`${API_URL}/v1/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(API_KEY ? { 'X-API-Key': API_KEY } : {}) },
        body: JSON.stringify({ text }),
        signal: ctrl.signal,
      });
    } catch (e) {
      throw new Error(e.name === 'AbortError'
        ? 'The analysis timed out. Please retry.'
        : 'Could not reach the analysis service.');
    }
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const code = body?.error?.code;
      throw new Error(FRIENDLY[code] || body?.error?.message || `Analysis failed (${res.status}).`);
    }
    onStageUpdate(STAGES.length, 'Complete');
    return toUiResult(body);
  } finally {
    clearInterval(timer);
    clearTimeout(abort);
  }
}
