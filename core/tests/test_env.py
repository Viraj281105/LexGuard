import os

from lexguard._env import load_env


def test_loads_and_does_not_override(tmp_path, monkeypatch):
    f = tmp_path / ".env"
    f.write_text('# c\nGEMINI_API_KEY="abc"\nEMPTY=\nKEEP=fromfile\n', encoding="utf-8")
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("EMPTY", raising=False)
    monkeypatch.setenv("KEEP", "real")
    assert load_env(f) == [f]
    assert os.environ["GEMINI_API_KEY"] == "abc"
    assert "EMPTY" not in os.environ
    assert os.environ["KEEP"] == "real"
    monkeypatch.delenv("GEMINI_API_KEY")


def test_missing_file_is_fine(tmp_path):
    assert load_env(tmp_path / "nope.env") == []
