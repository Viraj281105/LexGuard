"""Text extraction (.txt/.md/.pdf/.docx) with optional local OCR fallback for scanned PDFs."""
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


def _ocr_pdf(doc) -> str:
    """Run local RapidOCR over rendered PDF pages if `rapidocr-onnxruntime` is installed."""
    try:
        from rapidocr_onnxruntime import RapidOCR
    except ImportError:
        return ""
    engine = RapidOCR()
    pages: list[str] = []
    for page in doc:
        png = page.get_pixmap(dpi=200).tobytes("png")
        result, _ = engine(png)
        if result:
            pages.append("\n".join(line[1] for line in result))
    return "\n\n".join(pages).strip()


def extract_pdf(path: Path) -> str:
    try:
        import pymupdf
    except ImportError as e:  # pragma: no cover
        raise UnsupportedFormatError("Install lexguard-core[pdf] to read PDFs.") from e
    doc = pymupdf.open(path)
    if doc.needs_pass:
        raise EncryptedDocumentError("The PDF is password-protected.")
    text = "\n\n".join(page.get_text() for page in doc).strip()
    if len(text) < MIN_CHARS:
        ocr_text = _ocr_pdf(doc)
        if len(ocr_text) >= MIN_CHARS:
            return _check(ocr_text)
        raise ScannedDocumentError(
            "No selectable text found; install lexguard-core[ocr] for scanned PDFs or upload a text PDF."
        )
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
