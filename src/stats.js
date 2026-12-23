/* Turns saved scores into verdicts and rates. No page code. */
((root) => {
  const GRADERS = [
    { id: 'exact', name: 'Exact match', how: 'Passes only the expected wording.' },
    { id: 'keyword', name: 'Keywords', how: 'Passes if the expected words appear.' },
    {
      id: 'similarity',
      name: 'Similarity model',
      how: 'Passes if the sentence is close in meaning to the right answer.',
      cutoff: 0.8,
    },
    { id: 'logic', name: 'Logic model', how: 'Passes if the answer implies the right answer.', cutoff: 0.5 },
    { id: 'judge', name: 'AI judge', how: 'Passes if a language model says the facts match.', cutoff: 0.5 },
  ];
  const KINDS = [
    { id: 'short', name: 'Right, in a few words', ok: 1 },
    { id: 'sentence', name: 'Right, same wording', ok: 1 },
    { id: 'long', name: 'Right, with extra detail', ok: 1 },
    { id: 'changed', name: 'One fact wrong', ok: 0 },
    { id: 'other', name: 'Answers something else', ok: 0 },
    { id: 'none', name: 'No answer', ok: 0 },
  ];
  const startCutoffs = () => Object.fromEntries(GRADERS.filter((g) => g.cutoff).map((g) => [g.id, g.cutoff]));
  const passes = (row, grader, cutoffs) =>
    grader in cutoffs ? row.scores[grader] >= cutoffs[grader] : row.scores[grader] === 1;

  // How often a grader gives the correct verdict: passing a right answer or failing a wrong one.
  function correct(rows, grader, cutoffs) {
    const n = rows.filter((r) => passes(r, grader, cutoffs) === Boolean(r.ok)).length;
    return { n, of: rows.length, rate: rows.length ? n / rows.length : 0 };
  }
  // The average of the two rates, so a grader cannot look good by passing or failing everything.
  function balanced(rows, grader, cutoffs) {
    const right = correct(
        rows.filter((r) => r.ok),
        grader,
        cutoffs,
      ),
      wrong = correct(
        rows.filter((r) => !r.ok),
        grader,
        cutoffs,
      );
    return { right, wrong, rate: (right.rate + wrong.rate) / 2 };
  }
  // What a grader's mistakes cost when passing a wrong answer is `weight` times as bad as rejecting a right one.
  function cost(rows, grader, cutoffs, weight) {
    let n = 0;
    for (const r of rows) {
      const p = passes(r, grader, cutoffs);
      if (p && !r.ok) n += weight;
      else if (!p && r.ok) n += 1;
    }
    return n;
  }
  // The cutoff with the lowest cost on these rows. Ties go to the middle of the longest winning stretch.
  function bestCutoff(rows, grader, weight) {
    let low = Infinity,
      runs = [];
    for (let k = 1; k <= 99; k++) {
      const c = cost(rows, grader, { [grader]: k / 100 }, weight);
      if (c < low) {
        low = c;
        runs = [[k, k]];
      } else if (c === low) {
        const r = runs.at(-1);
        if (r[1] === k - 1) r[1] = k;
        else runs.push([k, k]);
      }
    }
    const [a, b] = runs.sort((x, y) => y[1] - y[0] - (x[1] - x[0]))[0];
    return { cutoff: Math.round((a + b) / 2) / 100, cost: low };
  }
  // Two graders together: an answer passes only if both agree that it should.
  function pair(rows, a, b, cutoffs) {
    let right = 0,
      wrong = 0,
      R = 0,
      W = 0;
    for (const r of rows) {
      const p = passes(r, a, cutoffs) && passes(r, b, cutoffs);
      if (r.ok) {
        R++;
        if (p) right++;
      } else {
        W++;
        if (!p) wrong++;
      }
    }
    return {
      right: { n: right, of: R, rate: R ? right / R : 0 },
      wrong: { n: wrong, of: W, rate: W ? wrong / W : 0 },
    };
  }
  const api = { cost, bestCutoff, pair, GRADERS, KINDS, startCutoffs, passes, correct, balanced };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Stats = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
