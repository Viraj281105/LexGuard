import json
from pathlib import Path

from lexguard import MockProvider
from lexguard.cli import main
from lexguard.evals import run
from test_pipeline import output

ROOT = Path(__file__).parent.parent
OPP = (ROOT / "evals/contracts/employment_oppressive.txt").read_text(encoding="utf-8")


def _clause(i, quote, cat):
    return {"id": f"clause_{i:02d}", "title": "t", "category": cat, "severity": "high",
            "quote": quote, "legal_explanation": "e", "plain_english": "p",
            "is_industry_standard": False, "confidence": 0.9,
            "courtroom": {"prosecution": "p", "defense": "d", "verdict": "v"},
            "consequences": [{"scenario": "s", "outcome": "o"}],
            "redline": {"original": quote, "suggested": "fair", "reasoning": "r"}}


def test_eval_harness_scores_mock():
    q = "Employee agrees not to work for any competitor within a 50 mile radius for two years post-employment."
    p = MockProvider(lambda s, u: json.dumps(
        output([_clause(1, q, "non_compete")], score=20)) if "Employment" in u else
        json.dumps(output([], score=90)))
    rep = run(ROOT / "evals/golden.json", p)
    assert rep["cases"][0]["recall"] == 1 / 8
    assert rep["cases"][0]["level_ok"] and rep["cases"][1]["level_ok"]


def test_cli_exit_code_and_markdown(tmp_path, capsys):
    f = tmp_path / "c.txt"
    f.write_text(OPP, encoding="utf-8")
    q = "Employee agrees not to work for any competitor within a 50 mile radius for two years post-employment."
    p = MockProvider([output([_clause(1, q, "non_compete")], score=10)])
    code = main(["analyze", str(f), "--format", "md"], provider=p)
    out = capsys.readouterr().out
    assert code == 2 and "Contract Risk Report" in out and "not legal advice" in out


def test_cli_error_codes(tmp_path, capsys):
    f = tmp_path / "e.txt"
    f.write_text("   ", encoding="utf-8")
    assert main(["analyze", str(f)], provider=MockProvider([{}])) == 10
    assert main(["analyze", str(tmp_path / "missing.txt")], provider=MockProvider([{}])) == 11
