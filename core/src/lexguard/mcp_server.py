"""MCP server exposing LexGuard to any MCP client (stdio by default).

Run:  lexguard-mcp        (needs `pip install lexguard-core[mcp,groq]` and GROQ_API_KEY)
"""
from __future__ import annotations

from pathlib import Path

from ._env import load_default_env
from .errors import LexGuardError
from .extract import extract_text
from .pipeline import analyze
from .rubric import SEVERITY_DEFINITIONS
from .schema import json_schema
from .taxonomy import ClauseCategory

MAX_INLINE_CHARS = 400_000


def _provider():
    from .provider import GroqProvider

    return GroqProvider()


def analyze_contract_text(text: str, min_confidence: float = 0.0, provider=None) -> dict:
    """Pure implementation behind the `analyze_contract` tool."""
    try:
        result = analyze(text, provider or _provider(), min_confidence=min_confidence)
        return result.model_dump(mode="json")
    except LexGuardError as e:
        return {"error": e.to_dict()}


def analyze_contract_file(path: str, min_confidence: float = 0.0, provider=None) -> dict:
    """Pure implementation behind the `analyze_contract_file` tool."""
    p = Path(path).expanduser()
    if not p.is_file():
        return {"error": {"code": "file_not_found", "message": str(p)}}
    try:
        return analyze_contract_text(extract_text(p), min_confidence, provider)
    except LexGuardError as e:
        return {"error": e.to_dict()}


def rubric() -> dict:
    return {
        "categories": [c.value for c in ClauseCategory],
        "severity_definitions": {k.value: v for k, v in SEVERITY_DEFINITIONS.items()},
    }


def build_server():  # pragma: no cover - thin wiring, needs `mcp` installed
    try:  # mcp 2.x
        from mcp.server.mcpserver import MCPServer as FastMCP
    except ImportError:  # mcp 1.x
        from mcp.server.fastmcp import FastMCP

    load_default_env()
    mcp = FastMCP("lexguard")

    @mcp.tool(name="analyze_contract")
    def _tool_text(text: str, min_confidence: float = 0.0) -> dict:
        """Analyse contract text for risky clauses from the signer's perspective.

        Returns structured JSON (lexguard.analysis/1.0): overall risk, clauses with verbatim
        quotes, plain-English explanations and suggested redlines. Not legal advice.
        """
        return analyze_contract_text(text, min_confidence)

    @mcp.tool(name="analyze_contract_file")
    def _tool_file(path: str, min_confidence: float = 0.0) -> dict:
        """Analyse a local contract file (.txt, .pdf, .docx) and return the same JSON."""
        return analyze_contract_file(path, min_confidence)

    @mcp.resource("lexguard://schema")
    def schema() -> dict:
        """JSON Schema of the analysis output."""
        return json_schema()

    @mcp.resource("lexguard://rubric")
    def rubric_resource() -> dict:
        """Clause categories and severity definitions."""
        return rubric()

    return mcp


def main() -> None:  # pragma: no cover
    build_server().run()


if __name__ == "__main__":  # pragma: no cover
    main()
