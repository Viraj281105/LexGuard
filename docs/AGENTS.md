# Using LexGuard from AI agents

Two integration paths. Both need `GROQ_API_KEY` in the environment of the process that runs the engine.

```bash
cd core && pip install -e ".[mcp,groq,pdf,docx]"
```

## A. MCP server (any MCP-capable client)

Command: `lexguard-mcp` (stdio). Tools: `analyze_contract(text, min_confidence)` and `analyze_contract_file(path, min_confidence)`. Resources: `lexguard://schema`, `lexguard://rubric`.

Most clients accept this standard config shape (file location varies by client; check its docs):

```json
{
  "mcpServers": {
    "lexguard": {
      "command": "D:/Projects/LexGuard/core/.venv/Scripts/lexguard-mcp.exe",
      "env": { "GROQ_API_KEY": "your-key" }
    }
  }
}
```
Use the full path to the executable in your venv (`.venv/bin/lexguard-mcp` on macOS/Linux) so the client doesn't depend on PATH.

Smoke test without a client: `python -c "from lexguard.mcp_server import build_server; build_server()"`.

## B. Agent skill (SKILL.md)

Copy `core/skills/lexguard/` into your agent's skills directory (the folder name must stay `lexguard`). The skill tells the agent when to trigger, how to run `scripts/analyze.py` (or the MCP tool), how to present results and which errors to expect. It requires the package installed (`pip install -e core[...]`) in the Python that the agent's shell uses.

Skill directories differ per product (user-level vs project-level); consult your agent's customization docs for the right location.

## Result handling rules for agents
1. Show overall level + score, then top issues by severity.
2. Quote clauses verbatim from `clauses[].quote`; never invent or rewrite them.
3. Surface `warnings` (e.g. prompt-injection flag, dropped clauses) and `missing_protections`.
4. Always include `disclaimer`. Recommend a lawyer for `critical` findings.
5. On `{"error": {code}}`, follow the SKILL.md error table (e.g. ask for a text version on `scanned_document`).

## Status
Tool wiring is unit-tested with a mocked model; it has **not** yet been verified inside specific client products or against live Gemini. Treat client-specific setup as unverified until you've tried it.
