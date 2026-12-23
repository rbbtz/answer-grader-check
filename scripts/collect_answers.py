"""Ask two small open models all 24 questions, with and without the visitor guide.

Greedy decoding, so the answers are the same on every run with the same library versions.
Usage: python3 scripts/collect_answers.py   (downloads about 4 GB of models the first time)
"""
import gc
import json
import pathlib

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

from questions import ANSWERABLE, NOT_IN_GUIDE

ROOT = pathlib.Path(__file__).resolve().parent.parent
GUIDE = (ROOT / "data/policy.txt").read_text()
MODELS = ["Qwen/Qwen2.5-0.5B-Instruct", "Qwen/Qwen2.5-1.5B-Instruct"]
BASE = "You answer visitor questions for the Harbor Street Museum. Reply in one or two short sentences."
WITH = BASE + " Use only the visitor guide below. If the guide does not have the answer, say that it does not say.\n\n" + GUIDE

OUT = ROOT / "data/model_answers.json"
rows = json.loads(OUT.read_text()) if OUT.exists() else []
QUESTIONS = [a["q"] for a in ANSWERABLE] + NOT_IN_GUIDE

for name in MODELS:
    short = name.split("/")[1]
    if sum(r["model"] == short for r in rows) == 2 * len(QUESTIONS):
        continue  # finished in an earlier run
    rows = [r for r in rows if r["model"] != short]
    tok = AutoTokenizer.from_pretrained(name)
    model = AutoModelForCausalLM.from_pretrained(name, dtype=torch.bfloat16).eval()
    for guide in (True, False):
        for i, q in enumerate(QUESTIONS):
            chat = [{"role": "system", "content": WITH if guide else BASE}, {"role": "user", "content": q}]
            ids = tok.apply_chat_template(chat, add_generation_prompt=True, return_tensors="pt", return_dict=True)
            with torch.no_grad():
                out = model.generate(**ids, max_new_tokens=60, do_sample=False, temperature=None, top_p=None, top_k=None)
            text = tok.decode(out[0][ids["input_ids"].shape[1]:], skip_special_tokens=True).strip()
            rows.append({"model": short, "guide": guide, "question": i, "answer": text})
            print(short, guide, i, text[:100].replace("\n", " "), flush=True)
    OUT.write_text(json.dumps(rows, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    del model
    gc.collect()
