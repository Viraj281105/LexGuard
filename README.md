# LexGuard

> Read before you bleed. AI contract risk review that flags one-sided clauses from the **signer's** point of view, with **verified quotes**, plain-English explanations and suggested redlines.

**Status: v0.1 (local-first).** Evaluated on a 15-contract benchmark suite (`core/evals/golden.json`, `openai/gpt-oss-120b` via Groq): **93.9% recall · 95.0% precision · 93.3% risk-level accuracy · 100% quote verification**. Not legal advice.

## What's in this repo

| Path | What it is |
|---|---|
| `core/` | Python engine (`lexguard-core`): schema, pipeline, CLI, HTTP API, MCP server, agent skill, evals |
| `src/` | React web app (a thin client of the API) |
| `docs/` | Original problem statement and planning docs |

```mermaid
flowchart TD
  Core["core: extract → segment → model → validate → verify quotes"]
  Core --> CLI["CLI: lexguard analyze"]
  Core --> API["FastAPI /v1/analyze"]
  Core --> MCP["MCP server"]
  Core --> SKILL["SKILL.md package"]
  API --> WEB["React web app"]
```

## How accuracy is protected
- Output is a strict, versioned schema (`lexguard.analysis/1.0`, see `core/skills/lexguard/references/schema.json`); unknown fields are rejected.
- Every flagged clause must include a **verbatim quote**. Quotes not found in the source text are dropped and reported in `warnings`.
- The risk level is computed from the score by a fixed rubric, never taken from the model.
- Contract text is treated as untrusted data; suspected prompt injection is flagged.
- Invalid model output is retried (max 2) then fails with a typed error.

## Quick start

### 1. Engine / CLI
```bash
cd core
python -m venv .venv && .venv/Scripts/activate      # Windows; use source .venv/bin/activate on macOS/Linux
pip install -e ".[dev,api,mcp,groq,pdf,docx]"
export GROQ_API_KEY=...                             # PowerShell: $env:GROQ_API_KEY="..."
lexguard analyze ../test/Text_test.txt --format md
pytest -q
```
Exit codes: `0` low/medium · `1` high · `2` critical · `10` engine error · `11` file not found.

### 2. API + web app (one command on Windows)
```bash
# Put GROQ_API_KEY in core/.env first, then from repo root:
npm install && npm run dev:all
```
This starts FastAPI on `http://127.0.0.1:18473` and the React UI on `http://localhost:18474`.

Or run them manually in two terminals:
```bash
# terminal 1 (core/)
export LEXGUARD_API_KEYS=devkey                     # unset = auth DISABLED (dev only)
uvicorn lexguard.api:create_app --factory --port 18473
# terminal 2 (repo root)
cp .env.example .env                                # set VITE_API_KEY=devkey
npm install && npm run dev -- --port 18474
```
API env vars: `GROQ_API_KEY`, `LEXGUARD_API_KEYS`, `LEXGUARD_RATE_LIMIT` (per min, default 10), `LEXGUARD_MAX_UPLOAD` (bytes), `LEXGUARD_CORS_ORIGINS`, `GOOGLE_TTS_KEY` (optional, for `/v1/tts`).
Endpoints: `POST /v1/analyze`, `POST /v1/analyze/file`, `POST /v1/tts`, `GET /v1/schema`, `GET /health`.

## Using LexGuard from AI agents
See [docs/AGENTS.md](docs/AGENTS.md) for MCP and skill setup.

## Known limitations
- No OCR: scanned PDFs are rejected with `scanned_document`.
- Contracts over 400k characters are rejected.
- Legal sources are model-suggested and unverified; always check them.
- Evaluation set is 15 curated contracts (expanding toward full CUAD benchmark).
- English only. Jurisdiction detection is model-based, no jurisdiction-specific rules.
- Rate limiting is in-memory (single instance). The web client key is revocable but visible in the browser; real per-user auth is not implemented yet.

## Roadmap
Larger labelled eval set (CUAD-style) with CI gate · OCR · playbooks (compare against your own acceptable terms) · per-user auth and cost caps · OpenAPI function-calling definitions.

## License
See [LICENSE](LICENSE).
