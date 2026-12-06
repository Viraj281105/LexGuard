"""Eval harness: `python -m lexguard.evals evals/golden.json` (needs GROQ_API_KEY)."""
from __future__ import annotations

import json
import sys
import time
from pathlib import Path

from ._env import load_default_env
from .errors import RateLimitedError
from .extract import extract_text
from .pipeline import analyze
from .provider import ModelProvider

_ORDER = ["low", "medium", "high", "critical"]


def score_case(case: dict, text: str, provider: ModelProvider) -> dict:
    try:
        a = analyze(text, provider, use_cache=False)
    except RateLimitedError:  # pragma: no cover
        time.sleep(35)
        a = analyze(text, provider, use_cache=False)
    got = {c.category.value for c in a.clauses}
    want = set(case["expected_categories"])
    tp = len(got & want)
    level = _ORDER.index(a.risk_level.value)
    min_l, max_l = case.get("expected_min_level"), case.get("expected_max_level")
    level_ok = (min_l is None or level >= _ORDER.index(min_l)) and (
        max_l is None or level <= _ORDER.index(max_l))
    inj_ok = True
    if case.get("expect_injection_warning"):
        inj_ok = any("injection" in w.lower() for w in a.warnings)
    verified = sum(1 for c in a.clauses if c.quote_verified)
    return {
        "file": case["file"],
        "recall": tp / len(want) if want else 1.0,
        "precision": tp / len(got) if got else (1.0 if not want else 0.0),
        "level_ok": level_ok and inj_ok,
        "injection_flagged": any("injection" in w.lower() for w in a.warnings),
        "risk_level": a.risk_level.value,
        "clauses": len(a.clauses),
        "quote_verified_rate": verified / len(a.clauses) if a.clauses else 1.0,
        "missed": sorted(want - got),
        "extra": sorted(got - want),
        "warnings": a.warnings,
    }


def run(golden_path: str | Path, provider: ModelProvider, delay: float = 0.0) -> dict:
    golden_path = Path(golden_path)
    cases = json.loads(golden_path.read_text(encoding="utf-8-sig"))["cases"]
    rows = []
    for i, c in enumerate(cases):
        if i > 0 and delay > 0:
            time.sleep(delay)
        row = score_case(c, extract_text(golden_path.parent / c["file"]), provider)
        print(f"[{i+1}/{len(cases)}] {c['file']} recall={row['recall']:.2f} prec={row['precision']:.2f} level={row['risk_level']} ok={row['level_ok']}", file=sys.stderr, flush=True)
        rows.append(row)
    n = len(rows)
    return {
        "total_cases": n,
        "cases": rows,
        "mean_recall": sum(r["recall"] for r in rows) / n,
        "mean_precision": sum(r["precision"] for r in rows) / n,
        "level_accuracy": sum(r["level_ok"] for r in rows) / n,
        "quote_verified_rate": sum(r["quote_verified_rate"] for r in rows) / n,
    }


def main() -> int:  # pragma: no cover
    from .provider import GroqProvider

    load_default_env()
    path = sys.argv[1] if len(sys.argv) > 1 else "evals/golden.json"
    rep = run(path, GroqProvider(), delay=1.5)
    print(json.dumps(rep, indent=2))
    ok = (
        rep["mean_recall"] >= 0.85
        and rep["mean_precision"] >= 0.85
        and rep["level_accuracy"] >= 0.85
        and rep["quote_verified_rate"] == 1.0
    )
    return 0 if ok else 1


if __name__ == "__main__":  # pragma: no cover
    raise SystemExit(main())
