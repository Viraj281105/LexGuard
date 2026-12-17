"""Split contract text into context-sized chunks on natural boundaries."""
from __future__ import annotations

import re

_SENTENCE = re.compile(r"(?<=[.;:!?])\s+")


def _hard_split(par: str, limit: int) -> list[str]:
    parts, cur = [], ""
    for sent in _SENTENCE.split(par):
        while len(sent) > limit:  # pathological: no punctuation
            if cur:
                parts.append(cur)
                cur = ""
            parts.append(sent[:limit])
            sent = sent[limit:]
        if len(cur) + len(sent) + 1 > limit and cur:
            parts.append(cur)
            cur = sent
        else:
            cur = f"{cur} {sent}".strip()
    if cur:
        parts.append(cur)
    return parts


def segment(text: str, max_chars: int = 30000) -> list[str]:
    """Return chunks of at most ``max_chars``; paragraphs are never split unless oversized."""
    if max_chars < 200:
        raise ValueError("max_chars too small")
    text = text.strip()
    if len(text) <= max_chars:
        return [text] if text else []
    paragraphs: list[str] = []
    for p in re.split(r"\n\s*\n", text):
        p = p.strip()
        if not p:
            continue
        paragraphs.extend(_hard_split(p, max_chars) if len(p) > max_chars else [p])
    chunks, cur = [], ""
    for p in paragraphs:
        if cur and len(cur) + len(p) + 2 > max_chars:
            chunks.append(cur)
            cur = p
        else:
            cur = f"{cur}\n\n{p}" if cur else p
    if cur:
        chunks.append(cur)
    return chunks
