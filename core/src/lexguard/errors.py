"""Typed errors raised by the engine (stable codes for agents/APIs)."""
from __future__ import annotations


class LexGuardError(Exception):
    code = "internal_error"

    def __init__(self, message: str):
        super().__init__(message)
        self.message = message

    def to_dict(self) -> dict:
        return {"code": self.code, "message": self.message}


class EmptyTextError(LexGuardError):
    code = "empty_text"


class UnsupportedFormatError(LexGuardError):
    code = "unsupported_format"


class EncryptedDocumentError(LexGuardError):
    code = "encrypted_document"


class ScannedDocumentError(LexGuardError):
    code = "scanned_document"


class TooLongError(LexGuardError):
    code = "too_long"


class ModelInvalidOutputError(LexGuardError):
    code = "model_invalid_output"


class RateLimitedError(LexGuardError):
    code = "rate_limited"


class ProviderError(LexGuardError):
    code = "provider_error"
