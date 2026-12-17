import json

from lexguard import MockProvider
from lexguard.mcp_server import analyze_contract_file, analyze_contract_text, rubric
from test_pipeline import CONTRACT, Q1, clause, output


def test_text_tool_returns_json_serialisable():
    p = MockProvider([output([clause(1, Q1)])])
    res = analyze_contract_text(CONTRACT, provider=p)
    json.dumps(res)
    assert res["schema_version"] == "lexguard.analysis/1.0" and res["clauses"][0]["quote_verified"]


def test_text_tool_returns_error_dict():
    res = analyze_contract_text("  ", provider=MockProvider([{}]))
    assert res["error"]["code"] == "empty_text"


def test_file_tool(tmp_path):
    f = tmp_path / "c.txt"
    f.write_text(CONTRACT, encoding="utf-8")
    res = analyze_contract_file(str(f), provider=MockProvider([output([clause(1, Q1)])]))
    assert "clauses" in res
    assert analyze_contract_file(str(tmp_path / "no.txt"))["error"]["code"] == "file_not_found"
    (tmp_path / "x.rtf").write_text("hello world")
    assert analyze_contract_file(str(tmp_path / "x.rtf"))["error"]["code"] == "unsupported_format"


def test_rubric_resource():
    r = rubric()
    assert "non_compete" in r["categories"] and "critical" in r["severity_definitions"]
