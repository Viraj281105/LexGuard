"""The analysis pipeline: segment -> model -> validate/repair -> merge -> verify quotes."""
from __future__ import annotations

import hashlib

from pydantic import ValidationError

from ._version import __version__
from .errors import EmptyTextError, ModelInvalidOutputError, TooLongError
from .prompts import PROMPT_VERSION, SYSTEM_PROMPT, build_user_prompt, detect_injection
from .provider import ModelProvider
from .rubric import level_for_score
from .schema import (
    Analysis,
    Clause,
    Meta,
    ModelAnalysis,
    normalise_text,
    verify_quotes,
)
from .segmenter import segment

MAX_REPAIRS = 2
MAX_TOTAL_CHARS = 400_000
_MODEL_SCHEMA = ModelAnalysis.model_json_schema()
_CACHE: dict[str, Analysis] = {}


def _call_chunk(provider: ModelProvider, chunk: str, i: int, n: int) -> ModelAnalysis:
    error: str | None = None
    for _ in range(MAX_REPAIRS + 1):
        raw = provider.generate_json(SYSTEM_PROMPT, build_user_prompt(chunk, i, n, error), _MODEL_SCHEMA)
        try:
            return ModelAnalysis.model_validate_json(raw)
        except ValidationError as e:
            error = str(e)[:600]
    raise ModelInvalidOutputError(f"Model output failed validation after retries: {error}")


def _merge(parts: list[ModelAnalysis]) -> ModelAnalysis:
    first = parts[0]
    if len(parts) == 1:
        return first
    seen: set[str] = set()
    clauses = []
    for p in parts:
        for c in p.clauses:
            key = normalise_text(c.quote)
            if key not in seen:
                seen.add(key)
                clauses.append(c)
    vit = [p.vitals.model_dump() for p in parts]
    vitals = {k: max(v[k] for v in vit) for k in vit[0]}  # worst case per dimension
    return first.model_copy(update={
        "overall_score": min(p.overall_score for p in parts),
        "vitals": type(first.vitals)(**vitals),
        "clauses": clauses,
        "missing_protections": sorted({m for p in parts for m in p.missing_protections}),
        "legal_sources": list({s.uri: s for p in parts for s in p.legal_sources}.values()),
    })


def analyze(
    text: str,
    provider: ModelProvider,
    *,
    chunk_chars: int = 30000,
    min_confidence: float = 0.0,
    use_cache: bool = True,
    playbook=None,
) -> Analysis:
    """Analyse contract text and return a validated, quote-verified ``Analysis``."""
    text = (text or "").strip()
    if not text:
        raise EmptyTextError("No contract text provided.")
    if len(text) > MAX_TOTAL_CHARS:
        raise TooLongError(f"Contract exceeds {MAX_TOTAL_CHARS} characters.")

    key = hashlib.sha256(f"{PROMPT_VERSION}|{provider.name}|{chunk_chars}|{text}".encode()).hexdigest()
    if use_cache and key in _CACHE:
        return _CACHE[key].model_copy(deep=True)

    chunks = segment(text, chunk_chars)
    merged = _merge([_call_chunk(provider, c, i, len(chunks)) for i, c in enumerate(chunks)])

    warnings: list[str] = []
    if detect_injection(text):
        warnings.append("Possible prompt-injection text detected in the document; review manually.")

    # Renumber ids (chunks may collide) and build engine-owned fields.
    clauses = [
        Clause(**{**c.model_dump(), "id": f"clause_{i:02d}"})
        for i, c in enumerate(merged.clauses, start=1)
    ]
    data = merged.model_dump()
    data.pop("clauses")
    analysis = Analysis(
        **data,
        clauses=clauses,
        risk_level=level_for_score(merged.overall_score),
        warnings=warnings,
        meta=Meta(model=provider.name, prompt_version=PROMPT_VERSION, engine_version=__version__),
    )
    verify_quotes(analysis, text)

    kept = [c for c in analysis.clauses if c.quote_verified and c.confidence >= min_confidence]
    dropped = len(analysis.clauses) - len(kept)
    if dropped:
        analysis.warnings.append(f"{dropped} clause(s) dropped: quote not found in source or low confidence.")
    for i, c in enumerate(kept, start=1):
        c.id = f"clause_{i:02d}"
    analysis.clauses = kept

    if use_cache:
        _CACHE[key] = analysis.model_copy(deep=True)
    if playbook is not None:
        from .playbook import evaluate_playbook

        analysis.playbook_violations = evaluate_playbook(analysis, playbook)
    return analysis
