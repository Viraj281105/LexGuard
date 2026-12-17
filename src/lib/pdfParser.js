// src/lib/pdfParser.js — Client-side PDF text extraction using pdf.js
import * as pdfjsLib from 'pdfjs-dist';

// ─────────────────────────────────────────────────────────────
// PDF.js Worker Configuration
// Worker is resolved by Vite from node_modules so it always matches the library
// ─────────────────────────────────────────────────────────────
// Bundled worker matching the installed pdfjs-dist version (no CDN version drift).
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

/** Maximum characters to extract from a PDF before truncation */
const MAX_CHARS = 50000;

/** Maximum file size in bytes (10 MB) */
const MAX_FILE_SIZE = 10 * 1024 * 1024;

// ─────────────────────────────────────────────────────────────
// File Validation
// ─────────────────────────────────────────────────────────────

/**
 * Validates a browser File object for PDF processing.
 * Checks existence, MIME type, and file size.
 *
 * @param {File} file - The file to validate
 * @returns {{ valid: boolean, error: string | null }}
 *   valid is true if the file passes all checks;
 *   error contains a human-readable message if validation fails.
 */
export function validateFile(file) {
  if (!file) {
    return { valid: false, error: 'No file provided. Please select a PDF document.' };
  }

  if (file.type !== 'application/pdf') {
    return {
      valid: false,
      error: `Invalid file type: "${file.type || 'unknown'}". LexGuard only accepts PDF documents.`,
    };
  }

  if (file.size > MAX_FILE_SIZE) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File is too large (${sizeMB} MB). Maximum allowed size is 10 MB.`,
    };
  }

  return { valid: true, error: null };
}

// ─────────────────────────────────────────────────────────────
// PDF Text Extraction
// ─────────────────────────────────────────────────────────────

/**
 * Extracts all text content from a PDF file entirely client-side.
 * No server upload required — processing happens in the browser using pdf.js.
 *
 * @param {File} file - A browser File object representing the PDF
 * @returns {Promise<string>} The extracted text content, cleaned and joined.
 *   Truncated at 50,000 characters if the document exceeds that limit.
 * @throws {Error} Human-readable error for password-protected, corrupted,
 *   or empty PDFs.
 */
export async function extractTextFromPDF(file) {
  // Read the file as an ArrayBuffer
  const arrayBuffer = await file.arrayBuffer();

  // Load the PDF document
  let pdf;
  try {
    pdf = await pdfjsLib.getDocument({
      data: arrayBuffer,
      useSystemFonts: true,
    }).promise;
  } catch (err) {
    // Password-protected PDF
    if (
      err.name === 'PasswordException' ||
      err.message?.toLowerCase().includes('password')
    ) {
      throw new Error(
        'This PDF is password-protected. Please remove the password and try again.'
      );
    }

    // Corrupted or unreadable file
    throw new Error(
      'This PDF appears to be corrupted or unreadable. Please try a different file.'
    );
  }

  // Extract text from all pages
  const pageTexts = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      .map((item) => item.str)
      .join(' ');
    pageTexts.push(pageText);
  }

  // Join all pages with double newlines
  let fullText = pageTexts.join('\n\n');

  // Clean excessive whitespace: collapse multiple spaces, normalize line breaks
  fullText = fullText
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  // Check for empty extraction
  if (!fullText || fullText.length < 20) {
    throw new Error(
      'No readable text found in this PDF. The document may be image-based (scanned). LexGuard requires text-based PDFs.'
    );
  }

  // Truncate if exceeding maximum
  if (fullText.length > MAX_CHARS) {
    console.warn(
      `[LexGuard] PDF text exceeds ${MAX_CHARS} characters (${fullText.length}). Truncating to ${MAX_CHARS}.`
    );
    fullText = fullText.slice(0, MAX_CHARS);
  }

  return fullText;
}
