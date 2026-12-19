"""Builds the web app for GitHub Pages: the skill's report template filled with the demo review."""
import json
import pathlib

root = pathlib.Path(__file__).resolve().parent.parent
template = (root / "skills/contract-risk-review/assets/report.html").read_text(encoding="utf-8")
review = json.loads((root / "site/demo-review.json").read_text(encoding="utf-8"))
data = json.dumps(review, ensure_ascii=False).replace("<", "\\u003c")
out = root / "site/app/index.html"
out.parent.mkdir(exist_ok=True)
out.write_text(template.replace("__REVIEW_JSON__", data, 1), encoding="utf-8")
print("built", out)
