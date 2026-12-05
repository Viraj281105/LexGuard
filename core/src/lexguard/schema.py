"""Versioned output schema `lexguard.analysis/1.0` (single source of truth)."""
from __future__ import annotations

import re
from datetime import UTC, datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from .rubric import DISCLAIMER, level_for_score
from .taxonomy import ClauseCategory, Severity

SCHEMA_VERSION = "lexguard.analysis/1.0"
Score = Annotated[int, Field(ge=0, le=100)]


class _Base(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Span(_Base):
    """Character offsets of a quote in the normalised source text."""

    start: int = Field(ge=0)
    end: int = Field(gt=0)
    page: int | None = Field(default=None, ge=1)

    @model_validator(mode="after")
    def _ordered(self) -> Span:
        if self.end <= self.start:
            raise ValueError("span.end must be > span.start")
        return self


class Parties(_Base):
    signer: str
    counterparty: str


class Vitals(_Base):
    financial_risk: Score
    privacy_exposure: Score
    power_balance: Score
    exit_freedom: Score
    ip_ownership_risk: Score


class CourtroomView(_Base):
    prosecution: str
    defense: str
    verdict: str


class Consequence(_Base):
    scenario: str
    outcome: str


class Redline(_Base):
    original: str
    suggested: str
    reasoning: str


class Clause(_Base):
    id: str = Field(pattern=r"^clause_\d{2,}$")
    title: str
    category: ClauseCategory
    severity: Severity
    quote: str = Field(min_length=10, description="VERBATIM text from the contract")
    span: Span | None = None
    quote_verified: bool = False
    legal_explanation: str
    plain_english: str
    is_industry_standard: bool
    confidence: float = Field(ge=0, le=1)
    courtroom: CourtroomView | None = None
    consequences: list[Consequence] = []
    redline: Redline | None = None


class LegalSource(_Base):
    title: str
    uri: str = Field(pattern=r"^https?://")


class Summary(_Base):
    legal: str
    plain_english: str


class Meta(_Base):
    model: str
    prompt_version: str
    engine_version: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))


class PlaybookViolation(_Base):
    rule_id: str
    category: ClauseCategory
    message: str
    clause_ids: list[str] = []
    severity: Severity


class Analysis(_Base):
    schema_version: Literal["lexguard.analysis/1.0"] = SCHEMA_VERSION
    contract_type: str
    parties: Parties
    jurisdiction: str | None = None
    language: str = "en"
    overall_score: Score = Field(description="0-100, higher = safer")
    risk_level: Severity
    vitals: Vitals
    summary: Summary
    clauses: list[Clause]
    missing_protections: list[str] = []
    legal_sources: list[LegalSource] = []
    playbook_violations: list[PlaybookViolation] = []
    warnings: list[str] = []
    disclaimer: str = DISCLAIMER
    meta: Meta

    @model_validator(mode="after")
    def _consistent(self) -> Analysis:
        ids = [c.id for c in self.clauses]
        if len(ids) != len(set(ids)):
            raise ValueError("duplicate clause ids")
        if self.risk_level != level_for_score(self.overall_score):
            raise ValueError("risk_level does not match overall_score band")
        if not self.disclaimer.strip():
            raise ValueError("disclaimer must not be empty")
        return self


_NORM_TRANS = str.maketrans({
    "\u2018": "'",
    "\u2019": "'",
    "\u201c": '"',
    "\u201d": '"',
    "\u2010": "-",
    "\u2011": "-",
    "\u2012": "-",
    "\u2013": "-",
    "\u2014": "-",
    "\u2212": "-",
    "\u00a0": " ",
})


def normalise_text(s: str) -> str:
    """Whitespace/quote/hyphen-insensitive form used for quote verification."""
    return re.sub(r"\s+", " ", s.translate(_NORM_TRANS)).strip().lower()


def verify_quotes(analysis: Analysis, source_text: str) -> Analysis:
    """Mark each clause's quote as verified if it appears in the source; fill spans.

    Callers should drop or down-rank clauses where ``quote_verified`` is False.
    """
    hay = normalise_text(source_text)
    for clause in analysis.clauses:
        needle = normalise_text(clause.quote)
        idx = hay.find(needle)
        clause.quote_verified = idx != -1
        if idx != -1:
            clause.span = Span(start=idx, end=idx + len(needle))
    return analysis


class ModelClause(_Base):
    """Clause as produced by the LLM (engine adds span/quote_verified)."""

    id: str = Field(pattern=r"^clause_\d{2,}$")
    title: str
    category: ClauseCategory
    severity: Severity
    quote: str = Field(min_length=10)
    legal_explanation: str
    plain_english: str
    is_industry_standard: bool
    confidence: float = Field(ge=0, le=1)
    courtroom: CourtroomView | None = None
    consequences: list[Consequence] = []
    redline: Redline | None = None


class ModelAnalysis(_Base):
    """LLM output contract: Analysis minus engine-owned fields."""

    contract_type: str
    parties: Parties
    jurisdiction: str | None = None
    language: str = "en"
    overall_score: Score
    vitals: Vitals
    summary: Summary
    clauses: list[ModelClause]
    missing_protections: list[str] = []
    legal_sources: list[LegalSource] = []


def json_schema() -> dict:
    return Analysis.model_json_schema()
