"""Minimal .env loader (no dependency). Real environment variables always win."""
from __future__ import annotations

import os
from pathlib import Path


def load_env(*paths: str | Path) -> list[Path]:
    """Load KEY=VALUE lines from the first-found files. Returns the files loaded."""
    candidates = [Path(p) for p in paths] or [Path.cwd() / ".env"]
    loaded = []
    for p in candidates:
        if not p.is_file():
            continue
        for line in p.read_text(encoding="utf-8-sig").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            k, v = k.strip(), v.strip().strip('"').strip("'")
            if k and v:
                os.environ.setdefault(k, v)  # never override the real environment
        loaded.append(p)
    return loaded


def load_default_env() -> None:
    """Search the current directory, then the core package root (core/.env)."""
    load_env(Path.cwd() / ".env", Path(__file__).resolve().parents[2] / ".env")
