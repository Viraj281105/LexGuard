import sys
from types import SimpleNamespace

import pytest

from lexguard.errors import ProviderError, RateLimitedError
from lexguard.provider import GroqProvider


class _FakeCompletions:
    def __init__(self, reply=None, exc=None):
        self.reply = reply
        self.exc = exc
        self.last_kwargs = None

    def create(self, **kwargs):
        self.last_kwargs = kwargs
        if self.exc:
            raise self.exc
        return SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content=self.reply))])


def _fake_groq(monkeypatch, completions):
    class FakeGroq:
        def __init__(self, api_key=None):
            self.api_key = api_key
            self.chat = SimpleNamespace(completions=completions)

    monkeypatch.setitem(sys.modules, "groq", SimpleNamespace(Groq=FakeGroq))


def test_groq_requires_key(monkeypatch):
    _fake_groq(monkeypatch, _FakeCompletions())
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    with pytest.raises(ProviderError, match="GROQ_API_KEY"):
        GroqProvider()


def test_groq_passes_schema_and_json_mode(monkeypatch):
    comp = _FakeCompletions(reply='{"ok": true}')
    _fake_groq(monkeypatch, comp)
    monkeypatch.setenv("GROQ_API_KEY", "gsk_test")
    p = GroqProvider()
    out = p.generate_json("sys", "usr", {"type": "object"})
    assert out == '{"ok": true}'
    assert comp.last_kwargs["model"] == "openai/gpt-oss-120b"
    assert comp.last_kwargs["response_format"] == {"type": "json_object"}
    assert '"type": "object"' in comp.last_kwargs["messages"][0]["content"]


def test_groq_rate_limit_mapped(monkeypatch):
    _fake_groq(monkeypatch, _FakeCompletions(exc=RuntimeError("429 rate_limit_exceeded")))
    p = GroqProvider(api_key="gsk_test")
    with pytest.raises(RateLimitedError):
        p.generate_json("sys", "usr", {})
