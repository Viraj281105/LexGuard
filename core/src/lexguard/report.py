"""Render an Analysis as a Markdown report."""
from __future__ import annotations

from .schema import Analysis

_ICON = {"critical": "🔴", "high": "🟠", "medium": "🟡", "low": "🟢"}


def to_markdown(a: Analysis) -> str:
    out = [
        f"# Contract Risk Report — {a.contract_type}",
        (f"**Overall:** {_ICON[a.risk_level.value]} {a.risk_level.value.upper()} "
        f"(safety score {a.overall_score}/100) · Signer: {a.parties.signer} · "
        f"Counterparty: {a.parties.counterparty} · Jurisdiction: {a.jurisdiction or 'unknown'}"),
        "", "## Summary", a.summary.plain_english, "",
        "## Risk vitals (higher = riskier)",
    ]
    out += [f"- {k.replace('_', ' ').title()}: {v}" for k, v in a.vitals.model_dump().items()]
    out += ["", f"## Clauses ({len(a.clauses)})"]
    for c in a.clauses:
        out += [
            (f"### {_ICON[c.severity.value]} {c.title} — {c.severity.value} "
            f"({c.category.value}, confidence {c.confidence:.0%})"),
            f"> {c.quote}", "", c.plain_english,
        ]
        if c.redline:
            out += ["", f"**Suggested redline:** {c.redline.suggested}", f"*Why:* {c.redline.reasoning}"]
        out.append("")
    if a.playbook_violations:
        out += [
            "## Playbook Violations",
            *[f"- {_ICON[v.severity.value]} **{v.rule_id}** ({v.category.value}): {v.message}"
              for v in a.playbook_violations],
            "",
        ]
    if a.missing_protections:
        out += ["## Missing protections", *[f"- {m}" for m in a.missing_protections], ""]
    if a.warnings:
        out += ["## Warnings", *[f"- {w}" for w in a.warnings], ""]
    out += ["---", f"_{a.disclaimer}_"]
    return "\n".join(out)
