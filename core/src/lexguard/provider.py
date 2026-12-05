"""Model provider interface. The engine never imports an LLM SDK directly."""
from __future__ import annotations

import json
import os
from collections.abc import Callable
from typing import Protocol

from .errors import ProviderError, RateLimitedError


class ModelProvider(Protocol):
    name: str

    def generate_json(self, system: str, user: str, schema: dict) -> str:
        """Return a JSON string conforming (hopefully) to ``schema``."""
        ...


class MockProvider:
    """Deterministic provider for tests: pass a callable or a list of canned responses."""

    name = "mock"

    def __init__(self, responder: Callable[[str, str], str] | list[str | dict]):
        self._responder = responder
        self.calls: list[tuple[str, str]] = []
        self._i = 0

    def generate_json(self, system: str, user: str, schema: dict) -> str:
        self.calls.append((system, user))
        if callable(self._responder):
            return self._responder(system, user)
        item = self._responder[min(self._i, len(self._responder) - 1)]
        self._i += 1
        return item if isinstance(item, str) else json.dumps(item)


class GeminiProvider:
    """Gemini via the google-genai SDK with enforced JSON schema output."""

    def __init__(self, model: str = "gemini-2.5-flash", api_key: str | None = None):
        try:
            from google import genai
        except ImportError as e:  # pragma: no cover
            raise ProviderError("Install lexguard-core[gemini] to use Gemini.") from e
        key = api_key or os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
        if not key:
            raise ProviderError("Set GEMINI_API_KEY.")
        self._genai = genai
        self._client = genai.Client(api_key=key)
        self.name = model

    def generate_json(self, system: str, user: str, schema: dict) -> str:  # pragma: no cover
        from google.genai import types

        try:
            resp = self._client.models.generate_content(
                model=self.name,
                contents=user,
                config=types.GenerateContentConfig(
                    system_instruction=system,
                    temperature=0,
                    response_mime_type="application/json",
                    response_json_schema=schema,
                ),
            )
        except Exception as e:  # SDK raises several types
            msg = str(e)
            if "429" in msg or "RESOURCE_EXHAUSTED" in msg:
                raise RateLimitedError(msg) from e
            raise ProviderError(msg) from e
        if not resp.text:
            raise ProviderError("Empty response from model.")
        return resp.text


class GroqProvider:
    """Groq via the official `groq` SDK with JSON object mode + schema guidance."""

    def __init__(self, model: str = "openai/gpt-oss-120b", api_key: str | None = None):
        try:
            from groq import Groq
        except ImportError as e:  # pragma: no cover
            raise ProviderError("Install lexguard-core[groq] to use Groq.") from e
        key = api_key or os.environ.get("GROQ_API_KEY")
        if not key:
            raise ProviderError("Set GROQ_API_KEY.")
        self._client = Groq(api_key=key)
        self.name = model

    def generate_json(self, system: str, user: str, schema: dict) -> str:
        sys_with_schema = (
            f"{system}\n\nYou MUST respond with a single valid JSON object matching this JSON Schema:\n"
            f"{json.dumps(schema)}"
        )
        try:
            resp = self._client.chat.completions.create(
                model=self.name,
                temperature=0,
                response_format={"type": "json_object"},
                messages=[
                    {"role": "system", "content": sys_with_schema},
                    {"role": "user", "content": user},
                ],
            )
        except Exception as e:
            msg = str(e)
            if "429" in msg or "rate_limit" in msg.lower():
                raise RateLimitedError(msg) from e
            raise ProviderError(msg) from e
        text = resp.choices[0].message.content if resp.choices else None
        if not text:
            raise ProviderError("Empty response from model.")
        return text
