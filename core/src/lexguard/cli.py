"""Command line interface: `lexguard analyze contract.pdf --format md`."""
from __future__ import annotations

import argparse
import sys

from . import __version__
from ._env import load_default_env
from .errors import LexGuardError
from .extract import extract_text
from .pipeline import analyze
from .report import to_markdown
from .schema import json_schema
from .taxonomy import Severity

# Exit codes for CI use: 0 low/medium, 1 high, 2 critical; 10+ = tool errors.
_EXIT = {Severity.LOW: 0, Severity.MEDIUM: 0, Severity.HIGH: 1, Severity.CRITICAL: 2}


def main(argv: list[str] | None = None, provider=None) -> int:
    ap = argparse.ArgumentParser(prog="lexguard", description="Contract risk analysis.")
    ap.add_argument("--version", action="version", version=__version__)
    sub = ap.add_subparsers(dest="cmd", required=True)
    a = sub.add_parser("analyze", help="Analyse a contract (.txt/.pdf/.docx or '-' for stdin).")
    a.add_argument("file")
    a.add_argument("--format", choices=["json", "md"], default="json")
    a.add_argument("--model", default="openai/gpt-oss-120b")
    a.add_argument("--min-confidence", type=float, default=0.0)
    a.add_argument("--playbook", default=None, help="YAML/JSON playbook path or preset name (e.g. 'standard').")
    sub.add_parser("schema", help="Print the output JSON Schema.")
    d = sub.add_parser("diff", help="Compare two contract versions (.txt/.pdf/.docx).")
    d.add_argument("old_file")
    d.add_argument("new_file")
    d.add_argument("--format", choices=["json", "md"], default="json")
    d.add_argument("--model", default="openai/gpt-oss-120b")
    d.add_argument("--playbook", default=None, help="YAML/JSON playbook path or preset name.")
    args = ap.parse_args(argv)
    load_default_env()

    if args.cmd == "schema":
        import json
        print(json.dumps(json_schema(), indent=2))
        return 0

    try:
        if args.cmd == "diff":
            from .diff import diff_contracts, diff_to_markdown
            from .playbook import load_playbook

            old_t, new_t = extract_text(args.old_file), extract_text(args.new_file)
            if provider is None:
                from .provider import GroqProvider
                provider = GroqProvider(model=args.model)
            pb = load_playbook(args.playbook) if args.playbook else None
            diff_res = diff_contracts(old_t, new_t, provider, playbook=pb)
            print(diff_to_markdown(diff_res) if args.format == "md" else diff_res.model_dump_json(indent=2))
            if any(c.severity == Severity.CRITICAL for c in diff_res.added_clauses):
                return 2
            return 1 if (diff_res.added_clauses or diff_res.new_playbook_violations) else 0

        text = sys.stdin.read() if args.file == "-" else extract_text(args.file)
        if provider is None:
            from .provider import GroqProvider
            provider = GroqProvider(model=args.model)
        pb = None
        if args.playbook:
            from .playbook import load_playbook
            pb = load_playbook(args.playbook)
        result = analyze(text, provider, min_confidence=args.min_confidence, playbook=pb)
    except LexGuardError as e:
        import json
        print(json.dumps({"error": e.to_dict()}), file=sys.stderr)
        return 10
    except FileNotFoundError as e:
        print(f'{{"error": {{"code": "file_not_found", "message": "{e.filename}"}}}}', file=sys.stderr)
        return 11

    print(to_markdown(result) if args.format == "md" else result.model_dump_json(indent=2))
    code = _EXIT[result.risk_level]
    return max(code, 1) if result.playbook_violations else code


if __name__ == "__main__":  # pragma: no cover
    raise SystemExit(main())
