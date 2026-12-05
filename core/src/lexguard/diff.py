"""Contract-vs-contract diff: spot newly introduced risks and removed clauses."""
from __future__ import annotations

import difflib

from pydantic import BaseModel, ConfigDict

from .pipeline import analyze
from .provider import ModelProvider
from .schema import Clause, PlaybookViolation, normalise_text
from .taxonomy import Severity


class SeverityChange(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str
    category: str
    old_severity: Severity
    new_severity: Severity
    quote: str


class ContractDiff(BaseModel):
    model_config = ConfigDict(extra="forbid")

    old_score: int
    new_score: int
    score_delta: int
    old_risk_level: Severity
    new_risk_level: Severity
    added_clauses: list[Clause] = []
    removed_clauses: list[Clause] = []
    severity_changes: list[SeverityChange] = []
    new_playbook_violations: list[PlaybookViolation] = []
    text_diff: str = ""


def diff_contracts(
    old_text: str,
    new_text: str,
    provider: ModelProvider,
    *,
    playbook=None,
    use_cache: bool = True,
) -> ContractDiff:
    """Compare two contract drafts and return newly added risks, removals, and score delta."""
    old_a = analyze(old_text, provider, use_cache=use_cache, playbook=playbook)
    new_a = analyze(new_text, provider, use_cache=use_cache, playbook=playbook)

    old_by_q = {normalise_text(c.quote): c for c in old_a.clauses}
    new_by_q = {normalise_text(c.quote): c for c in new_a.clauses}

    added = [c for q, c in new_by_q.items() if q not in old_by_q]
    removed = [c for q, c in old_by_q.items() if q not in new_by_q]

    changes: list[SeverityChange] = []
    for q, nc in new_by_q.items():
        oc = old_by_q.get(q)
        if oc and oc.severity != nc.severity:
            changes.append(SeverityChange(
                title=nc.title,
                category=nc.category.value,
                old_severity=oc.severity,
                new_severity=nc.severity,
                quote=nc.quote,
            ))

    old_v = {v.rule_id for v in old_a.playbook_violations}
    new_v = [v for v in new_a.playbook_violations if v.rule_id not in old_v]

    udiff = "\n".join(difflib.unified_diff(
        old_text.splitlines(), new_text.splitlines(),
        fromfile="old", tofile="new", lineterm="", n=2,
    ))

    return ContractDiff(
        old_score=old_a.overall_score,
        new_score=new_a.overall_score,
        score_delta=new_a.overall_score - old_a.overall_score,
        old_risk_level=old_a.risk_level,
        new_risk_level=new_a.risk_level,
        added_clauses=added,
        removed_clauses=removed,
        severity_changes=changes,
        new_playbook_violations=new_v,
        text_diff=udiff[:8000],
    )


def diff_to_markdown(d: ContractDiff) -> str:
    sign = "+" if d.score_delta > 0 else ""
    lines = [
        "# Contract Diff Report",
        (
            f"**Safety Score:** {d.old_score} -> {d.new_score} ({sign}{d.score_delta}) · "
            f"Risk: {d.old_risk_level.value} -> {d.new_risk_level.value}"
        ),
        "",
        f"## Added Risky Clauses ({len(d.added_clauses)})",
    ]
    if not d.added_clauses:
        lines.append("- None")
    for c in d.added_clauses:
        lines += [f"- **{c.title}** ({c.severity.value}, {c.category.value}): > {c.quote}"]
    lines += ["", f"## Removed Clauses ({len(d.removed_clauses)})"]
    if not d.removed_clauses:
        lines.append("- None")
    for c in d.removed_clauses:
        lines += [f"- **{c.title}** ({c.severity.value}, {c.category.value})"]
    if d.new_playbook_violations:
        lines += ["", "## New Playbook Violations"]
        lines += [f"- **{v.rule_id}**: {v.message}" for v in d.new_playbook_violations]
    return "\n".join(lines)
