import sys
from types import SimpleNamespace

import pytest

from lexguard.errors import EmptyTextError, ScannedDocumentError, UnsupportedFormatError
from lexguard.extract import extract_text

pymupdf = pytest.importorskip("pymupdf")


def test_txt_and_errors(tmp_path):
    ok = tmp_path / "a.txt"
    ok.write_text("hello", encoding="utf-8")
    assert extract_text(ok) == "hello"

    empty = tmp_path / "e.txt"
    empty.write_text("   ", encoding="utf-8")
    with pytest.raises(EmptyTextError):
        extract_text(empty)

    bad = tmp_path / "x.exe"
    bad.write_text("hi", encoding="utf-8")
    with pytest.raises(UnsupportedFormatError):
        extract_text(bad)


def test_pdf_text_and_ocr_fallback(tmp_path, monkeypatch):
    text_pdf = tmp_path / "text.pdf"
    doc = pymupdf.open()
    page = doc.new_page()
    page.insert_text((72, 72), "This Employment Agreement is between Acme Corp and the Employee.")
    doc.save(text_pdf)
    doc.close()
    assert "Employment Agreement" in extract_text(text_pdf)

    blank_pdf = tmp_path / "scanned.pdf"
    doc2 = pymupdf.open()
    doc2.new_page()
    doc2.save(blank_pdf)
    doc2.close()

    # Without OCR installed/returning text -> ScannedDocumentError
    monkeypatch.setitem(sys.modules, "rapidocr_onnxruntime", None)
    with pytest.raises(ScannedDocumentError):
        extract_text(blank_pdf)

    # With RapidOCR returning >= 50 chars -> succeeds
    class FakeOCR:
        def __call__(self, png_bytes):
            assert png_bytes[:4] == b"\x89PNG"
            return [([0], "Scanned contract clause exceeding fifty characters in length.", 0.99)], None

    monkeypatch.setitem(sys.modules, "rapidocr_onnxruntime", SimpleNamespace(RapidOCR=FakeOCR))
    assert "Scanned contract clause" in extract_text(blank_pdf)
