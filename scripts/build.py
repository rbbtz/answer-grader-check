"""Join scores, labels and questions into the one data file the page reads.

Usage: python3 scripts/build.py
"""
import json
import pathlib

from questions import ANSWERABLE, NOT_IN_GUIDE

ROOT = pathlib.Path(__file__).resolve().parent.parent
read = lambda name: json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))  # noqa: E731

scores, answers, labels = read("scores.json"), read("model_answers.json"), read("labels.json")
scored = {(r["model"], r["guide"], r["question"]): r["scores"] for r in scores if r["set"] == "model"}
model = []
for a in answers:
    key = f"{a['model']}|{'guide' if a['guide'] else 'no guide'}|{a['question']}"
    label = labels["labels"][key]
    model.append({**a, "label": label, "ok": int(label == "right"), "scores": scored.get((a["model"], a["guide"], a["question"]))})

data = {
    "questions": [{"q": q["q"], "right": q["right"]} for q in ANSWERABLE] + [{"q": q, "right": None} for q in NOT_IN_GUIDE],
    "constructed": [{k: r[k] for k in ("question", "kind", "answer", "ok", "scores")} for r in scores if r["set"] == "constructed"],
    "model": model,
}
(ROOT / "data/results.js").write_text(
    "/* Written by scripts/build.py. */\n(function (root) {\n  const RESULTS = " + json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    + ";\n  if (typeof module !== 'undefined' && module.exports) module.exports = RESULTS;\n  root.RESULTS = RESULTS;\n"
    "})(typeof globalThis !== 'undefined' ? globalThis : this);\n", encoding="utf-8")
print(len(data["constructed"]), "constructed answers and", len(model), "model answers")
