// src/lib/pdfParser.js — client-side PDF validation and text extraction (pdfjs-dist)
import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MIN_TEXT_CHARS = 50;

/**
 * Validates a user-selected file.
 * @param {File} file
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateFile(file) {
  if (!file) return { valid: false, error: 'No file selected.' };
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
  if (!isPdf) return { valid: false, error: 'Only PDF files are supported.' };
  if (file.size > MAX_FILE_BYTES) return { valid: false, error: 'File is too large (max 10 MB).' };
  if (file.size === 0) return { valid: false, error: 'File is empty.' };
  return { valid: true };
}

/**
 * Extracts plain text from a PDF.
 * @param {File} file
 * @returns {Promise<string>}
 */
export async function extractTextFromPDF(file) {
  let pdf;
  try {
    const data = new Uint8Array(await file.arrayBuffer());
    pdf = await pdfjsLib.getDocument({ data }).promise;
  } catch (e) {
    if (e?.name === 'PasswordException') {
      throw new Error('This PDF is password-protected. Please remove the password and retry.');
    }
    throw new Error('Could not read this PDF. It may be corrupted.');
  }

  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    pages.push(content.items.map((it) => it.str).join(' '));
  }
  const text = pages.join('\n\n').replace(/[ \t]+/g, ' ').trim();
  if (text.length < MIN_TEXT_CHARS) {
    throw new Error('No readable text found. This looks like a scanned PDF (OCR is not supported yet).');
  }
  return text;
}
