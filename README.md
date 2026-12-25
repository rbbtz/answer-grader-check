# Answer Grader Check

**If a machine grades your AI, who checks the machine?**

[Open the live demo](https://rbbtz.github.io/answer-grader-check/)

[![Test](https://github.com/rbbtz/answer-grader-check/actions/workflows/test.yml/badge.svg)](https://github.com/rbbtz/answer-grader-check/actions/workflows/test.yml)

![Five report cards, each showing a grader and the grade it earned](docs/screenshot.png)

---

## The problem

Teams building AI assistants often score answers automatically, then use the score to decide what ships. A grader that cannot spot a wrong answer turns that decision into a guess.

I tested five graders on answers already known to be right or wrong. The setting is a visitor desk at a fictional museum, with [a one-page guide](data/policy.txt) of hours, prices and rules. Because the museum does not exist, no model could have learned the answers in training.

## What it does

| Feature | Why it is there |
|---|---|
| Grade six answers yourself first | A person who has just made the same choices understands the results |
| Say how costly a leak is | A wrong medical answer and a wrong gift shop answer deserve different cutoffs |
| Best cutoff for each grader | Finds the lowest cost on these answers and warns that new ones will do slightly worse |
| Two graders must agree | Shows what a second opinion catches and what it costs in good answers |
| Mistakes only | Goes straight to the answers worth reading |
| Download the marks | Every verdict in one file, for another tool |

## How the design works

Each grader gets one shape in one color. The idea comes from the Bauhaus, where Wassily Kandinsky asked students in 1923 which color belongs to the circle, the square and the triangle. The grade sits inside the shape, so five report cards read at a glance. Below them the page turns white, and rust marks only mistakes. The typeface is League Spartan, a bold geometric sans serif.

The colors come from one set in _A Dictionary of Color Combinations_, which Sanzo Wada began in the 1930s. Every project of mine uses the same set.

## What I found

**1. The similarity grader rewards wrong facts in familiar wording.** It passed 15 of the 18 answers that got one fact wrong. "Tickets can be refunded up to 48 hours before the visit" scored 0.99 out of 1. The right answer is 24 hours. Meanwhile it failed all 18 short right answers, such as "$18."

**2. Moving the cutoff does not fix it.** At 0.36, the cutoff with the best overall score, it passes most right answers and all 18 answers with a wrong fact.

**3. The AI judge looked perfect until it met real answers.** It caught all 54 wrong answers I wrote. On answers from real models it caught 26 of 32. It accepted "Groups of 12 typically need to book at least three months in advance" when the guide says two weeks. Tidy test cases had hidden the weakness.

**4. The logic model was the safest on real answers.** It caught all 32 wrong answers. The cost was failing 8 of 40 right ones.

**5. A model with the right document still invents.** Given the guide, the larger model answered all 18 covered questions correctly. On the six questions the guide does not cover, it made something up three times, including a $9 senior ticket.

| Grader | Written answers, overall | Real answers: right ones passed | Real answers: wrong ones caught |
|---|---|---|---|
| Exact match | 83% | 11 of 40 | 32 of 32 |
| Keywords | 98% | 36 of 40 | 30 of 32 |
| Similarity model | 56% | 27 of 40 | 30 of 32 |
| Logic model | 92% | 32 of 40 | 32 of 32 |
| AI judge | 94% | 37 of 40 | 26 of 32 |

"Overall" averages the share of right answers passed and the share of wrong answers caught, so a grader earns only 50 percent by passing everything.

## What I would recommend to a team

- **Do not use similarity alone** to check facts.
- **Test the grader on real output,** not only on examples the team wrote.
- **Use two graders with different weaknesses,** and send their disagreements to a person.
- **Test questions the document cannot answer.** That is where the larger model failed.

## How it works

1. [`scripts/questions.py`](scripts/questions.py) holds 24 questions. For the 18 the guide covers, it has three right answers and one with a fact changed. Two more wrong answers are added automatically: a true statement about something else, and a polite non-answer. That makes 108 answers whose correctness is known because of how they were written.
2. [`scripts/collect_answers.py`](scripts/collect_answers.py) asks two open models, Qwen 2.5 with 0.5 and 1.5 billion parameters, all 24 questions with and without the guide.
3. [`scripts/score.py`](scripts/score.py) runs the five graders over every answer to a covered question.
4. The page recalculates every rate when a cutoff moves.

| Grader | What it is |
|---|---|
| Exact match | Compares the text, ignoring case and punctuation |
| Keywords | Looks for expected words, chosen by hand for each question |
| Similarity model | [all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) with a cutoff of 0.80 |
| Logic model | [nli-deberta-v3-small](https://huggingface.co/cross-encoder/nli-deberta-v3-small), asked whether the answer implies the right one |
| AI judge | [Qwen2.5-1.5B-Instruct](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct), asked whether the facts match |

## Limits

- **The labels need a second reader.** I labeled the 96 model answers with an AI assistant reading each one against the guide. No independent human rater has checked them. The rules and labels are in [`data/labels.json`](data/labels.json).
- **It is a small test.** With 18 questions per group, one answer moves a rate by almost six points.
- **The keyword grader has an advantage.** The same person chose the keywords and wrote the test answers, so its 98 percent is generous.
- **The judge graded itself.** It is the same model as one of the two being tested. It is also small, and a larger judge would likely do better.
- **The comparison without the guide is not even.** Only the prompt with the guide told the model to say when it had no answer.

## How I would measure it in a product

These are proposed measures.

- **Outcome:** wrong answers that reach users, found by reviewing a random sample each week
- **Leading signal:** how often the grader and a human reviewer agree
- **Guardrail:** good answers blocked by the grader

## What I would do next

1. Have two people label the model answers separately and report how often they agree.
2. Add a larger judge and see whether the errors on real answers shrink.
3. Write wrong answers that copy how models fail, now that there are real ones to learn from.

## Run it

Download the folder and open `index.html`. There is nothing to install.

To repeat the experiment, with Python 3.10 or later and about 6 GB of free memory:

```
pip install torch transformers sentence-transformers
rm data/model_answers.json
python3 scripts/collect_answers.py
python3 scripts/score.py
python3 scripts/build.py
```

New answers need new labels in `data/labels.json` before the last step. On a two-core machine without a graphics card, the full run took about an hour.

Run the tests with Node 20 or later. They also check that the numbers in this file match the data.

```
npm test
```

Built with Python, PyTorch, Hugging Face Transformers, JavaScript, HTML and CSS.

## Quality checks

GitHub Actions runs these on every change:

| Check | Tool |
|---|---|
| Code style and common mistakes | [Biome](https://biomejs.dev) |
| Calculations | Node's built-in test runner |
| Every page in a real browser, at desktop and phone size | [Playwright](https://playwright.dev) |
| Accessibility rules, WCAG 2.1 AA | [axe](https://github.com/dequelabs/axe-core) |

```
npm install
npm run lint
npm test
npm run e2e
```

## About

I'm [Rob Betz](https://github.com/rbbtz), a product manager in Brooklyn. I have worked in visitor services at a museum, so these are questions I know well.

MIT License.
