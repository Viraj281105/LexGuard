"""HTTP API: keeps the Gemini key server-side. Run: uvicorn lexguard.api:app

Env:
  GROQ_API_KEY          model key (server only)
  LEXGUARD_API_KEYS     comma-separated client keys; if unset, auth is DISABLED (dev only)
  LEXGUARD_CORS_ORIGINS comma-separated allowed origins (default: none)
  LEXGUARD_RATE_LIMIT   requests per minute per client (default 10)
  LEXGUARD_MAX_UPLOAD   max upload bytes (default 10 MB)
  GOOGLE_TTS_KEY        Google Cloud TTS key for /v1/tts (server only)
"""
from __future__ import annotations

import os
import secrets
import tempfile
import time
from collections import defaultdict, deque
from pathlib import Path

from fastapi import Depends, FastAPI, File, Header, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from ._env import load_default_env
from ._version import __version__
from .errors import (
    EmptyTextError,
    EncryptedDocumentError,
    LexGuardError,
    ModelInvalidOutputError,
    RateLimitedError,
    ScannedDocumentError,
    TooLongError,
    UnsupportedFormatError,
)
from .extract import extract_text
from .pipeline import analyze
from .schema import Analysis, json_schema

_STATUS = {
    EmptyTextError: 422, UnsupportedFormatError: 415, EncryptedDocumentError: 422,
    ScannedDocumentError: 422, TooLongError: 413, RateLimitedError: 429,
    ModelInvalidOutputError: 502,
}


class AnalyzeRequest(BaseModel):
    text: str = Field(min_length=1, max_length=400_000)
    min_confidence: float = Field(default=0.0, ge=0, le=1)


class TTSRequest(BaseModel):
    text: str = Field(min_length=1, max_length=4000)


class RateLimiter:
    """Sliding-window limiter, in-memory (use Redis/Cloud Armor when scaling out)."""

    def __init__(self, per_minute: int):
        self.per_minute = per_minute
        self.hits: dict[str, deque[float]] = defaultdict(deque)

    def check(self, ident: str, now: float | None = None) -> bool:
        now = time.monotonic() if now is None else now
        q = self.hits[ident]
        while q and now - q[0] > 60:
            q.popleft()
        if len(q) >= self.per_minute:
            return False
        q.append(now)
        return True


def create_app(provider=None) -> FastAPI:
    load_default_env()
    app = FastAPI(title="LexGuard API", version=__version__)
    keys = {k.strip() for k in os.environ.get("LEXGUARD_API_KEYS", "").split(",") if k.strip()}
    limiter = RateLimiter(int(os.environ.get("LEXGUARD_RATE_LIMIT", "10")))
    max_upload = int(os.environ.get("LEXGUARD_MAX_UPLOAD", str(10 * 1024 * 1024)))
    origins = [o.strip() for o in os.environ.get("LEXGUARD_CORS_ORIGINS", "").split(",") if o.strip()]
    if origins:
        app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["GET", "POST"],
                           allow_headers=["Authorization", "X-API-Key", "Content-Type"])

    def get_provider():
        if provider is not None:
            return provider
        from .provider import GroqProvider
        return GroqProvider()

    def auth(request: Request, x_api_key: str | None = Header(default=None)) -> str:
        if keys:
            if not x_api_key or not any(secrets.compare_digest(x_api_key, k) for k in keys):
                raise HTTPException(401, {"code": "unauthorized", "message": "Invalid API key."})
            ident = x_api_key
        else:
            ident = request.client.host if request.client else "anon"
        if not limiter.check(ident):
            raise HTTPException(429, {"code": "rate_limited", "message": "Too many requests."})
        return ident

    @app.exception_handler(LexGuardError)
    async def _lg(_: Request, e: LexGuardError):
        return JSONResponse({"error": e.to_dict()}, status_code=_STATUS.get(type(e), 500))

    @app.exception_handler(HTTPException)
    async def _http(_: Request, e: HTTPException):
        body = e.detail if isinstance(e.detail, dict) else {"code": "http_error", "message": str(e.detail)}
        return JSONResponse({"error": body}, status_code=e.status_code)

    @app.get("/health")
    def health():
        return {"status": "ok", "version": __version__}

    @app.get("/v1/schema")
    def schema():
        return json_schema()

    @app.post("/v1/analyze", response_model=Analysis)
    def analyze_text(req: AnalyzeRequest, _: str = Depends(auth)):
        return analyze(req.text, get_provider(), min_confidence=req.min_confidence)

    @app.post("/v1/analyze/file", response_model=Analysis)
    async def analyze_upload(file: UploadFile = File(...), _: str = Depends(auth)):
        suffix = Path(file.filename or "").suffix.lower()
        if suffix not in {".txt", ".pdf", ".docx"}:
            raise UnsupportedFormatError(f"Unsupported file type: {suffix or 'unknown'}")
        data = await file.read(max_upload + 1)
        if len(data) > max_upload:
            raise TooLongError("File exceeds the upload limit.")
        with tempfile.TemporaryDirectory() as d:  # never persisted; deleted immediately
            path = Path(d) / f"upload{suffix}"
            path.write_bytes(data)
            text = extract_text(path)
        return analyze(text, get_provider())

    @app.post("/v1/tts")
    def tts(req: TTSRequest, _: str = Depends(auth)):
        """Server-side proxy to Google Cloud TTS so the key never reaches the browser."""
        key = os.environ.get("GOOGLE_TTS_KEY")
        if not key:
            raise HTTPException(503, {"code": "tts_unavailable", "message": "TTS is not configured."})
        import httpx

        try:
            r = httpx.post(
                "https://texttospeech.googleapis.com/v1/text:synthesize",
                headers={"X-Goog-Api-Key": key},
                json={
                    "input": {"text": req.text},
                    "voice": {"languageCode": "en-US", "name": "en-US-Neural2-D", "ssmlGender": "MALE"},
                    "audioConfig": {"audioEncoding": "MP3", "pitch": -2, "speakingRate": 0.9},
                },
                timeout=30,
            )
        except httpx.HTTPError as e:
            raise HTTPException(502, {"code": "tts_failed", "message": "TTS provider unreachable."}) from e
        if r.status_code != 200:
            raise HTTPException(502, {"code": "tts_failed", "message": "TTS provider error."})
        return {"audioContent": r.json().get("audioContent", "")}

    return app


app = create_app() if os.environ.get("LEXGUARD_AUTOSTART") else None  # `uvicorn lexguard.api:create_app --factory`
