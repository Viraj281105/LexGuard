import json

from lexguard import MockProvider
from lexguard.cli import main
from lexguard.diff import diff_contracts, diff_to_markdown
from lexguard.mcp_server import diff_contract_texts
from test_pipeline import CONTRACT, Q1, Q2, clause, output


def test_diff_detects_added_clause_and_score_drop():
    old_t = "1. Confidentiality. Keep secrets.\n\n" + Q1
    new_t = old_t + "\n\n" + Q2
    p = MockProvider(lambda s, u: json.dumps(
        output([clause(1, Q1, "non_compete", "high"), clause(2, Q2, "unilateral_amendment", "critical")], score=20)
        if Q2 in u else
        output([clause(1, Q1, "non_compete", "high")], score=45)
    ))
    d = diff_contracts(old_t, new_t, p, use_cache=False)
    assert d.score_delta == -25
    assert [c.category.value for c in d.added_clauses] == ["unilateral_amendment"]
    assert d.removed_clauses == []
    md = diff_to_markdown(d)
    assert "45 -> 20 (-25)" in md and "Added Risky Clauses (1)" in md


def test_cli_diff_and_mcp_diff(tmp_path, capsys):
    f1, f2 = tmp_path / "v1.txt", tmp_path / "v2.txt"
    f1.write_text("1. " + Q1, encoding="utf-8")
    f2.write_text("1. " + Q1 + "\n\n2. " + Q2, encoding="utf-8")
    p = MockProvider(lambda s, u: json.dumps(
        output([clause(1, Q1, "non_compete", "medium"), clause(2, Q2, "unilateral_amendment", "critical")], score=15)
        if Q2 in u else
        output([clause(1, Q1, "non_compete", "medium")], score=65)
    ))
    code = main(["diff", str(f1), str(f2), "--format", "md"], provider=p)
    out = capsys.readouterr().out
    assert code == 2 and "Contract Diff Report" in out
    mcp_res = diff_contract_texts(CONTRACT, CONTRACT + "\n\n" + Q2, provider=p)
    assert "score_delta" in mcp_res
