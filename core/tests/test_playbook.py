import pytest

from lexguard import MockProvider, analyze
from lexguard.cli import main
from lexguard.playbook import Playbook, evaluate_playbook, list_presets, load_playbook
from test_pipeline import CONTRACT, Q1, Q2, clause, output


def test_forbid_require_and_max_severity():
    p = MockProvider([output([
        clause(1, Q1, cat="non_compete", sev="critical"),
        clause(2, Q2, cat="indemnity", sev="high"),
    ], score=80)])
    pb = Playbook.model_validate({
        "name": "Test",
        "rules": [
            {"id": "r1", "category": "non_compete", "action": "forbid", "message": "No non-compete"},
            {"id": "r2", "category": "indemnity", "action": "max_severity", "max_severity": "medium", "message": "Cap"},
            {"id": "r3", "category": "governing_law", "action": "require", "message": "Need gov law"},
        ],
    })
    a = analyze(CONTRACT, p, use_cache=False, playbook=pb)
    assert [v.rule_id for v in a.playbook_violations] == ["r1", "r2", "r3"]
    assert a.playbook_violations[0].clause_ids == ["clause_01"]
    assert a.playbook_violations[2].clause_ids == []


def test_standard_preset_loads():
    assert "standard" in list_presets()
    pb = load_playbook("standard")
    assert pb.rules
    with pytest.raises(FileNotFoundError):
        load_playbook("does_not_exist")


def test_cli_playbook_bumps_exit_code(tmp_path, capsys):
    f = tmp_path / "c.txt"
    f.write_text(CONTRACT + "\n# playbook test", encoding="utf-8")
    p = MockProvider([output([clause(1, Q1, cat="non_compete", sev="medium")], score=90)])
    code = main(["analyze", str(f), "--playbook", "standard", "--format", "md"], provider=p)
    out = capsys.readouterr().out
    assert code == 1 and "Playbook Violations" in out and "no_non_compete" in out


def test_evaluate_playbook_passes_when_compliant():
    p = MockProvider([output([clause(1, Q1, cat="governing_law", sev="low")], score=90)])
    pb = Playbook.model_validate({
        "name": "Ok",
        "rules": [{"id": "req_law", "category": "governing_law", "action": "require", "message": "Need law"}],
    })
    a = analyze(CONTRACT, p, use_cache=False)
    assert evaluate_playbook(a, pb) == []
