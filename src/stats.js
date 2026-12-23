/* Turns saved scores into verdicts and rates. No page code. */
(function (root) {
  const GRADERS = [
    { id: 'exact', name: 'Exact match', how: 'Passes only the expected wording.' },
    { id: 'keyword', name: 'Keywords', how: 'Passes if the expected words appear.' },
    { id: 'similarity', name: 'Similarity model', how: 'Passes if the sentence is close in meaning to the right answer.', cutoff: 0.8 },
    { id: 'logic', name: 'Logic model', how: 'Passes if the answer implies the right answer.', cutoff: 0.5 },
    { id: 'judge', name: 'AI judge', how: 'Passes if a language model says the facts match.', cutoff: 0.5 }
  ];
  const KINDS = [
    { id: 'short', name: 'Right, in a few words', ok: 1 },
    { id: 'sentence', name: 'Right, same wording', ok: 1 },
    { id: 'long', name: 'Right, with extra detail', ok: 1 },
    { id: 'changed', name: 'One fact wrong', ok: 0 },
    { id: 'other', name: 'Answers something else', ok: 0 },
    { id: 'none', name: 'No answer', ok: 0 }
  ];
  const startCutoffs = () => Object.fromEntries(GRADERS.filter((g) => g.cutoff).map((g) => [g.id, g.cutoff]));
  const passes = (row, grader, cutoffs) => (grader in cutoffs ? row.scores[grader] >= cutoffs[grader] : row.scores[grader] === 1);

  // How often a grader gives the correct verdict: passing a right answer or failing a wrong one.
  function correct(rows, grader, cutoffs) {
    const n = rows.filter((r) => passes(r, grader, cutoffs) === Boolean(r.ok)).length;
    return { n, of: rows.length, rate: rows.length ? n / rows.length : 0 };
  }
  // The average of the two rates, so a grader cannot look good by passing or failing everything.
  function balanced(rows, grader, cutoffs) {
    const right = correct(rows.filter((r) => r.ok), grader, cutoffs), wrong = correct(rows.filter((r) => !r.ok), grader, cutoffs);
    return { right, wrong, rate: (right.rate + wrong.rate) / 2 };
  }
  const api = { GRADERS, KINDS, startCutoffs, passes, correct, balanced };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Stats = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
