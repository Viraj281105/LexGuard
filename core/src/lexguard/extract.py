"""Text extraction. PDF/DOCX support is optional (extras) so the core stays light."""
from __future__ import annotations

from pathlib import Path

from .errors import (
    EmptyTextError,
    EncryptedDocumentError,
    ScannedDocumentError,
    UnsupportedFormatError,
)

MIN_CHARS = 50


def _check(text: str) -> str:
    text = text.replace("\r\n", "\n").strip()
    if not text:
        raise EmptyTextError("The document contains no text.")
    return text


def extract_pdf(path: Path) -> str:
    try:
        import fitz  # PyMuPDF
    except ImportError as e:  # pragma: no cover
        raise UnsupportedFormatError("Install lexguard-core[pdf] to read PDFs.") from e
    doc = fitz.open(path)
    if doc.needs_pass:
        raise EncryptedDocumentError("The PDF is password-protected.")
    text = "\n\n".join(page.get_text() for page in doc).strip()
    if len(text) < MIN_CHARS:
        raise ScannedDocumentError("No selectable text found; the PDF looks scanned (OCR needed).")
    return _check(text)


def extract_docx(path: Path) -> str:
    try:
        import docx  # python-docx
    except ImportError as e:  # pragma: no cover
        raise UnsupportedFormatError("Install lexguard-core[docx] to read DOCX.") from e
    return _check("\n\n".join(p.text for p in docx.Document(str(path)).paragraphs))


def extract_text(path: str | Path) -> str:
    p = Path(path)
    suffix = p.suffix.lower()
    if suffix in {".txt", ".md"}:
        return _check(p.read_text(encoding="utf-8-sig", errors="replace"))
    if suffix == ".pdf":
        return extract_pdf(p)
    if suffix == ".docx":
        return extract_docx(p)
    raise UnsupportedFormatError(f"Unsupported file type: {suffix or 'unknown'}")
