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

## Overall contract health (0-100, higher = better)
Start at 100. Subtract per clause: critical -20 to -25 for the first two, then -8 each; high -8 to -12
(-5 each beyond the third); medium -3 to -5. This keeps scores from collapsing to 0 so that a bad and a
terrible contract can still be told apart. Floor at 0. Adjust up to ±10 for the vitals average.
Several critical clauses should land under 30.
Risk level: <=25 critical, 26-50 high, 51-75 medium, 76+ low.

## Clause confidence
- **high**: explicit wording, no dependence on outside law.
- **medium**: depends on context, a definition, or another section not shown.
- **low**: depends on jurisdiction-specific law or facts you cannot verify. Phrase it as a question to check.
Confidence does not change severity; it tells the reader how much to verify.
