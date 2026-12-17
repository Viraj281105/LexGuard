# Scoring rubric

## Clause severity (from the signer's perspective)
- **critical**: could plausibly cause serious financial harm (roughly >$50,000), loss of livelihood or
  ownership of important work, legal entrapment, or a severe privacy violation, and is not market-standard.
- **high**: creates a meaningful disadvantage or lasting restriction that a reasonable person would
  negotiate before signing.
- **medium**: one-sided or unclear but limited in impact; worth a question or small edit.
- **low**: standard, balanced, or favorable.
Judge by what the clause allows, not by how the other party says it will behave. Say whether the clause
is within market practice for this contract type and jurisdiction.

## Vitals (0-100, higher = more dangerous to the signer)
- **financialRisk**: money the signer could lose or owe (penalties, clawbacks, uncapped liability, fee changes).
- **privacyExposure**: data collection, monitoring, sharing, and lack of limits.
- **powerBalance**: 100 = fully one-sided against the signer, 0 = equal. Count unilateral amendment,
  one-way termination or indemnity.
- **exitFreedom**: 100 = trapped or restricted after leaving (lock-in, non-compete, forfeiture).
- **ipOwnershipRisk**: danger of losing ownership of existing or personal work.
Base each score on named clauses. If a dimension does not apply to this contract type, use 0 and say so.

## Overall contract health (1-99, higher = better)
Compute a penalty P from the clause severities, then convert it to a score. This never reaches 0, so a
bad contract and a terrible one still differ.

    P     = 20 x (critical clauses) + 8 x (high) + 2 x (medium) + 0 x (low)
    score = round(100 x 25 / (25 + P))

Then adjust using the average of the five vitals, from this table, and clamp the result to 1-99:

| Vitals average | Adjustment |
|---|---|
| 80 or more | -5 |
| 60 to 79 | -2 |
| 40 to 59 | 0 |
| 20 to 39 | +2 |
| below 20 | +5 |
 The adjustment applies after the formula, so it can
never lift a score above what the clauses justify by more than 5 points.

Worked values: no findings -> 99; one critical -> 56; two critical -> 38; three critical -> 29;
four critical + three high + two medium (P = 108) -> 19.

Risk level from the score: <=25 critical, 26-50 high, 51-75 medium, 76+ low. Three or more critical
clauses should land under 30; if your score disagrees, re-check your severities, not the formula.

## Clause confidence
- **high**: explicit wording, no dependence on outside law.
- **medium**: depends on context, a definition, or another section not shown.
- **low**: depends on jurisdiction-specific law or facts you cannot verify. Phrase it as a question to check, for example: "Is a 24-month nationwide non-compete enforceable where you live? Confirm with a local lawyer before relying on this clause."
Confidence does not change severity; it tells the reader how much to verify.
