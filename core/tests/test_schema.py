import pytest
from pydantic import ValidationError

from lexguard import Analysis, json_schema, verify_quotes
from lexguard.rubric import level_for_score
from lexguard.taxonomy import Severity

SOURCE = "6.1 Employee shall not compete with the Company for five (5) years worldwide."


def make(**over):
    base = {
        "contract_type": "Employment Agreement",
        "parties": {"signer": "Employee", "counterparty": "Acme"},
        "overall_score": 20,
        "risk_level": "critical",
        "vitals": {"financial_risk": 70, "privacy_exposure": 60, "power_balance": 80,
                   "exit_freedom": 90, "ip_ownership_risk": 50},
        "summary": {"legal": "x", "plain_english": "y"},
        "clauses": [{
            "id": "clause_01", "title": "Non-compete", "category": "non_compete",
            "severity": "critical",
            "quote": "Employee shall not compete with the Company for five (5) years worldwide.",
            "legal_explanation": "e", "plain_english": "p", "is_industry_standard": False,
            "confidence": 0.9,
            "courtroom": {"prosecution": "p", "defense": "d", "verdict": "v"},
            "consequences": [{"scenario": "s", "outcome": "o"}],
            "redline": {"original": "o", "suggested": "s", "reasoning": "r"},
        }],
        "meta": {"model": "m", "prompt_version": "v0", "engine_version": "0.1.0"},
    }
    base.update(over)
    return base


def test_valid_roundtrip():
    a = Analysis.model_validate(make())
    assert Analysis.model_validate_json(a.model_dump_json()) == a
    assert a.disclaimer


def test_risk_level_must_match_score():
    with pytest.raises(ValidationError):
        Analysis.model_validate(make(risk_level="low"))


def test_unknown_category_rejected():
    d = make()
    d["clauses"][0]["category"] = "made_up"
    with pytest.raises(ValidationError):
        Analysis.model_validate(d)


def test_extra_fields_rejected():
    with pytest.raises(ValidationError):
        Analysis.model_validate(make(surprise=1))


def test_duplicate_ids_rejected():
    d = make()
    d["clauses"].append(dict(d["clauses"][0]))
    with pytest.raises(ValidationError):
        Analysis.model_validate(d)


def test_quote_verification_sets_span():
    a = verify_quotes(Analysis.model_validate(make()), SOURCE)
    assert a.clauses[0].quote_verified and a.clauses[0].span


def test_hallucinated_quote_flagged():
    a = verify_quotes(Analysis.model_validate(make()), "A totally different contract text here.")
    assert not a.clauses[0].quote_verified


def test_quote_verification_handles_unicode_hyphens():
    d = make()
    d["clauses"][0]["quote"] = "five\u2011year non\u2011compete"
    a = verify_quotes(Analysis.model_validate(d), "Employee agrees to a five-year non-compete.")
    assert a.clauses[0].quote_verified


@pytest.mark.parametrize("score,level", [(0, Severity.CRITICAL), (25, Severity.CRITICAL),
                                         (26, Severity.HIGH), (51, Severity.MEDIUM),
                                         (76, Severity.LOW), (100, Severity.LOW)])
def test_bands(score, level):
    assert level_for_score(score) == level


def test_json_schema_exports():
    assert json_schema()["title"] == "Analysis"
