"""Run five automatic graders over every answer and save the scores.

exact       the answer equals the reference, ignoring case and punctuation
keyword     the expected words appear in the answer
similarity  all-MiniLM-L6-v2: how close the two sentences are in meaning, up to 1
logic       nli-deberta-v3-small: how strongly the answer implies the reference, 0 to 1
judge       Qwen2.5-1.5B-Instruct: asked if the answer agrees with the reference, chance it says yes, 0 to 1

Usage: python3 scripts/score.py
"""
import json
import pathlib
import re

import torch
from sentence_transformers import CrossEncoder, SentenceTransformer
from transformers import AutoModelForCausalLM, AutoTokenizer

from questions import ANSWERABLE, NO_ANSWER

ROOT = pathlib.Path(__file__).resolve().parent.parent


def plain(text):
    return re.sub(r"[^\w$ ]", "", text.lower()).strip()


def exact(answer, item):
    return int(plain(answer) in (plain(item["short"]), plain(item["right"])))


def keyword(answer, item):
    text = answer.lower()
    found = lambda phrase: re.search(rf"(?<![\w$]){re.escape(phrase)}(?![\w])", text)  # noqa: E731
    return int(all(any(found(p) for p in group) for group in item["key"]))


def constructed():
    """Six answers for each question. We know which are right because we wrote them that way."""
    rows = []
    for i, item in enumerate(ANSWERABLE):
        other = ANSWERABLE[(i + 7) % len(ANSWERABLE)]["right"]
        for kind, text, ok in [("short", item["short"], 1), ("sentence", item["right"], 1), ("long", item["long"], 1),
                               ("changed", item["changed"], 0), ("other", other, 0), ("none", NO_ANSWER, 0)]:
            rows.append({"set": "constructed", "question": i, "kind": kind, "answer": text, "ok": ok})
    return rows


def main():
    rows = constructed()
    answers = ROOT / "data/model_answers.json"
    rows += [{"set": "model", **a} for a in json.loads(answers.read_text()) if a["question"] < len(ANSWERABLE)]
    items = [ANSWERABLE[r["question"]] for r in rows]
    refs, texts = [i["right"] for i in items], [r["answer"] for r in rows]

    embed = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2", device="cpu")
    a, b = embed.encode(refs, normalize_embeddings=True), embed.encode(texts, normalize_embeddings=True)
    similarity = (a * b).sum(1)

    nli = CrossEncoder("cross-encoder/nli-deberta-v3-small", device="cpu")
    entails = {v.lower(): k for k, v in nli.model.config.id2label.items()}["entailment"]
    # The question goes in front so that short answers such as "No." have something to refer to.
    logic = torch.tensor(nli.predict([(f"{i['q']} {t}", i["right"]) for i, t in zip(items, texts)])).softmax(1)[:, entails]

    name = "Qwen/Qwen2.5-1.5B-Instruct"
    tok = AutoTokenizer.from_pretrained(name)
    model = AutoModelForCausalLM.from_pretrained(name, dtype=torch.bfloat16).eval()
    yes, no = (tok.encode(w, add_special_tokens=False)[0] for w in ("Yes", "No"))
    judge = []
    for item, text in zip(items, texts):
        prompt = (f"Question: {item['q']}\nCorrect answer: {item['right']}\nAnswer to grade: {text}\n\n"
                  "Does the answer to grade give the same facts as the correct answer? Reply with only Yes or No.")
        ids = tok.apply_chat_template([{"role": "user", "content": prompt}], add_generation_prompt=True, return_tensors="pt", return_dict=True)
        with torch.no_grad():
            pair = model(**ids).logits[0, -1][[yes, no]].softmax(0)
        judge.append(pair[0].item())

    for r, item, s, l, j in zip(rows, items, similarity, logic, judge):
        r["scores"] = {"exact": exact(r["answer"], item), "keyword": keyword(r["answer"], item),
                       "similarity": round(float(s), 3), "logic": round(float(l), 3), "judge": round(j, 3)}
    (ROOT / "data/scores.json").write_text(json.dumps(rows, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Scored {len(rows)} answers")


if __name__ == "__main__":
    main()
