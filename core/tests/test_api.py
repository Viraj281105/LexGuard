import json

import pytest
from fastapi.testclient import TestClient

from lexguard import MockProvider
from lexguard.api import RateLimiter, create_app
from test_pipeline import CONTRACT, Q1, clause, output


def client(monkeypatch, keys="", limit="100"):
    monkeypatch.setenv("LEXGUARD_API_KEYS", keys)
    monkeypatch.setenv("LEXGUARD_RATE_LIMIT", limit)
    p = MockProvider(lambda s, u: json.dumps(output([clause(1, Q1)])))
    return TestClient(create_app(p))


def test_health_and_schema(monkeypatch):
    c = client(monkeypatch)
    assert c.get("/health").json()["status"] == "ok"
    assert c.get("/v1/schema").json()["title"] == "Analysis"


def test_analyze_ok(monkeypatch):
    r = client(monkeypatch).post("/v1/analyze", json={"text": CONTRACT + " a"})
    assert r.status_code == 200 and r.json()["clauses"][0]["quote_verified"]


def test_auth_required_when_keys_set(monkeypatch):
    c = client(monkeypatch, keys="secret1")
    assert c.post("/v1/analyze", json={"text": CONTRACT}).status_code == 401
    assert c.post("/v1/analyze", json={"text": CONTRACT}, headers={"X-API-Key": "bad"}).status_code == 401
    ok = c.post("/v1/analyze", json={"text": CONTRACT + " b"}, headers={"X-API-Key": "secret1"})
    assert ok.status_code == 200


def test_rate_limit(monkeypatch):
    c = client(monkeypatch, limit="2")
    codes = [c.post("/v1/analyze", json={"text": CONTRACT + " c"}).status_code for _ in range(3)]
    assert codes == [200, 200, 429]


def test_validation_and_typed_errors(monkeypatch):
    c = client(monkeypatch)
    assert c.post("/v1/analyze", json={"text": ""}).status_code == 422
    r = c.post("/v1/analyze/file", files={"file": ("x.exe", b"abc")})
    assert r.status_code == 415 and r.json()["error"]["code"] == "unsupported_format"
    r = c.post("/v1/analyze/file", files={"file": ("e.txt", b"   ")})
    assert r.status_code == 422 and r.json()["error"]["code"] == "empty_text"


def test_upload_txt_and_size_limit(monkeypatch):
    c = client(monkeypatch)
    r = c.post("/v1/analyze/file", files={"file": ("c.txt", CONTRACT.encode())})
    assert r.status_code == 200
    monkeypatch.setenv("LEXGUARD_MAX_UPLOAD", "10")
    c2 = TestClient(create_app(MockProvider([output([])])))
    assert c2.post("/v1/analyze/file", files={"file": ("c.txt", b"x" * 50)}).status_code == 413


def test_limiter_window():
    rl = RateLimiter(1)
    assert rl.check("a", 0) and not rl.check("a", 10) and rl.check("a", 61)
    assert rl.check("b", 10)


@pytest.mark.parametrize("path", ["/v1/analyze", "/v1/analyze/file"])
def test_get_not_allowed(monkeypatch, path):
    assert client(monkeypatch).get(path).status_code == 405


def test_tts_unconfigured_returns_503(monkeypatch):
    monkeypatch.delenv("GOOGLE_TTS_KEY", raising=False)
    r = client(monkeypatch).post("/v1/tts", json={"text": "hello"})
    assert r.status_code == 503 and r.json()["error"]["code"] == "tts_unavailable"


def test_tts_proxy_success_and_key_not_leaked(monkeypatch):
    import httpx
    seen = {}

    def fake_post(url, headers=None, json=None, timeout=None):
        seen["headers"] = headers
        return httpx.Response(200, json={"audioContent": "QUJD"}, request=httpx.Request("POST", url))

    monkeypatch.setenv("GOOGLE_TTS_KEY", "tts-secret")
    monkeypatch.setattr(httpx, "post", fake_post)
    r = client(monkeypatch).post("/v1/tts", json={"text": "hello"})
    assert r.status_code == 200 and r.json() == {"audioContent": "QUJD"}
    assert seen["headers"]["X-Goog-Api-Key"] == "tts-secret" and "tts-secret" not in r.text


def test_tts_requires_auth(monkeypatch):
    assert client(monkeypatch, keys="k").post("/v1/tts", json={"text": "x"}).status_code == 401
