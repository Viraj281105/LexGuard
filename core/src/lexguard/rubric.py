"""Written risk rubric. Used in prompts and to make scoring reproducible."""
from __future__ import annotations

from .taxonomy import Severity

SEVERITY_DEFINITIONS: dict[Severity, str] = {
    Severity.CRITICAL: (
        "Likely unenforceable or abusive, or can cause severe, hard-to-reverse harm "
        "(loss of IP, livelihood, large uncapped liability, waiver of core legal rights)."
    ),
    Severity.HIGH: (
        "Heavily one-sided or well outside market norms; significant financial or legal "
        "exposure unless negotiated."
    ),
    Severity.MEDIUM: "Somewhat unfavourable or ambiguous; worth negotiating but not a blocker.",
    Severity.LOW: "Standard market term or minor concern.",
}

# Overall score is 0-100 where HIGHER = SAFER (matches the existing UI).
RISK_LEVEL_BANDS: list[tuple[int, Severity]] = [
    (25, Severity.CRITICAL),  # 0-25
    (50, Severity.HIGH),  # 26-50
    (75, Severity.MEDIUM),  # 51-75
    (100, Severity.LOW),  # 76-100
]


def level_for_score(score: int) -> Severity:
    """Map an overall safety score (0-100) to a risk level."""
    if not 0 <= score <= 100:
        raise ValueError(f"score out of range: {score}")
    for upper, level in RISK_LEVEL_BANDS:
        if score <= upper:
            return level
    raise AssertionError("unreachable")


DISCLAIMER = (
    "LexGuard provides automated analysis for information only. It is not legal advice "
    "and does not create a lawyer-client relationship. Consult a qualified lawyer "
    "before signing."
)
