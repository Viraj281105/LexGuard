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


def analyze_contract_text(
    text: str, min_confidence: float = 0.0, playbook: str | None = None, provider=None
) -> dict:
    """Pure implementation behind the `analyze_contract` tool."""
    try:
        pb = None
        if playbook:
            from .playbook import load_playbook

            pb = load_playbook(playbook)
        result = analyze(text, provider or _provider(), min_confidence=min_confidence, playbook=pb)
        return result.model_dump(mode="json")
    except FileNotFoundError as e:
        return {"error": {"code": "file_not_found", "message": str(e)}}
    except LexGuardError as e:
        return {"error": e.to_dict()}


def analyze_contract_file(
    path: str, min_confidence: float = 0.0, playbook: str | None = None, provider=None
) -> dict:
    """Pure implementation behind the `analyze_contract_file` tool."""
    p = Path(path).expanduser()
    if not p.is_file():
        return {"error": {"code": "file_not_found", "message": str(p)}}
    try:
        return analyze_contract_text(extract_text(p), min_confidence, playbook, provider)
    except LexGuardError as e:
        return {"error": e.to_dict()}


def diff_contract_texts(
    old_text: str, new_text: str, playbook: str | None = None, provider=None
) -> dict:
    """Pure implementation behind the `diff_contracts` tool."""
    try:
        from .diff import diff_contracts
        from .playbook import load_playbook

        pb = load_playbook(playbook) if playbook else None
        return diff_contracts(old_text, new_text, provider or _provider(), playbook=pb).model_dump(mode="json")
    except FileNotFoundError as e:
        return {"error": {"code": "file_not_found", "message": str(e)}}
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
    def _tool_text(text: str, min_confidence: float = 0.0, playbook: str | None = None) -> dict:
        """Analyse contract text for risky clauses from the signer's perspective.

        Optional `playbook` accepts a preset name (e.g. 'standard') or YAML/JSON file path.
        Returns structured JSON (lexguard.analysis/1.0). Not legal advice.
        """
        return analyze_contract_text(text, min_confidence, playbook)

    @mcp.tool(name="analyze_contract_file")
    def _tool_file(path: str, min_confidence: float = 0.0, playbook: str | None = None) -> dict:
        """Analyse a local contract file (.txt, .pdf, .docx) and return the same JSON."""
        return analyze_contract_file(path, min_confidence, playbook)

    @mcp.tool(name="diff_contracts")
    def _tool_diff(old_text: str, new_text: str, playbook: str | None = None) -> dict:
        """Compare two contract drafts and return added risks, removed clauses, and score delta."""
        return diff_contract_texts(old_text, new_text, playbook)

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
