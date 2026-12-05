"""Playbook evaluation: deterministic policy checks against an Analysis."""
from __future__ import annotations

from pathlib import Path
from typing import Literal

import yaml
from pydantic import BaseModel, ConfigDict

from .schema import Analysis, PlaybookViolation
from .taxonomy import ClauseCategory, Severity

_SEV_RANK = {Severity.LOW: 0, Severity.MEDIUM: 1, Severity.HIGH: 2, Severity.CRITICAL: 3}
_PRESETS_DIR = Path(__file__).resolve().parents[2] / "skills" / "lexguard" / "references" / "playbooks"


class PlaybookRule(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    category: ClauseCategory
    action: Literal["forbid", "require", "max_severity"]
    max_severity: Severity = Severity.MEDIUM
    message: str


class Playbook(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str
    rules: list[PlaybookRule]


def load_playbook(path_or_preset: str | Path) -> Playbook:
    """Load a YAML/JSON playbook from a file path or a built-in preset name (e.g. 'standard')."""
    p = Path(path_or_preset)
    if not p.is_file():
        preset = _PRESETS_DIR / f"{path_or_preset}.yaml"
        if preset.is_file():
            p = preset
        else:
            raise FileNotFoundError(f"Playbook not found: {path_or_preset}")
    data = yaml.safe_load(p.read_text(encoding="utf-8-sig"))
    return Playbook.model_validate(data)


def list_presets() -> list[str]:
    if not _PRESETS_DIR.is_dir():
        return []
    return sorted(p.stem for p in _PRESETS_DIR.glob("*.yaml"))


def evaluate_playbook(analysis: Analysis, playbook: Playbook) -> list[PlaybookViolation]:
    """Check an Analysis against a Playbook without any LLM calls."""
    violations: list[PlaybookViolation] = []
    by_cat: dict[ClauseCategory, list] = {}
    for c in analysis.clauses:
        by_cat.setdefault(c.category, []).append(c)

    for rule in playbook.rules:
        matches = by_cat.get(rule.category, [])
        if rule.action == "forbid" and matches:
            violations.append(PlaybookViolation(
                rule_id=rule.id,
                category=rule.category,
                message=rule.message,
                clause_ids=[c.id for c in matches],
                severity=max((c.severity for c in matches), key=lambda s: _SEV_RANK[s]),
            ))
        elif rule.action == "require" and not matches:
            violations.append(PlaybookViolation(
                rule_id=rule.id,
                category=rule.category,
                message=rule.message,
                clause_ids=[],
                severity=Severity.HIGH,
            ))
        elif rule.action == "max_severity":
            bad = [c for c in matches if _SEV_RANK[c.severity] > _SEV_RANK[rule.max_severity]]
            if bad:
                violations.append(PlaybookViolation(
                    rule_id=rule.id,
                    category=rule.category,
                    message=rule.message,
                    clause_ids=[c.id for c in bad],
                    severity=max((c.severity for c in bad), key=lambda s: _SEV_RANK[s]),
                ))
    return violations
