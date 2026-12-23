const test = require('node:test');
const assert = require('node:assert/strict');
const { GRADERS, KINDS, startCutoffs, passes, correct, balanced } = require('../src/stats.js');
const RESULTS = require('../data/results.js');

const row = (ok, similarity, exact = 0) => ({ ok, scores: { similarity, exact } });

test('scored graders use the cutoff and the others use the saved verdict', () => {
  assert.equal(passes(row(1, 0.8), 'similarity', { similarity: 0.8 }), true);
  assert.equal(passes(row(1, 0.79), 'similarity', { similarity: 0.8 }), false);
  assert.equal(passes(row(1, 0, 1), 'exact', {}), true);
});

test('passing everything or failing everything earns half marks', () => {
  const rows = [row(1, 0.9), row(1, 0.9), row(1, 0.9), row(0, 0.9)];
  assert.equal(balanced(rows, 'similarity', { similarity: 0 }).rate, 0.5);
  assert.equal(balanced(rows, 'similarity', { similarity: 1 }).rate, 0.5);
  assert.deepEqual(correct(rows, 'similarity', { similarity: 0 }), { n: 3, of: 4, rate: 0.75 });
});

test('the constructed set is complete: 18 questions, six kinds, half right and half wrong', () => {
  assert.equal(RESULTS.constructed.length, 108);
  for (const k of KINDS) {
    const rows = RESULTS.constructed.filter((r) => r.kind === k.id);
    assert.equal(new Set(rows.map((r) => r.question)).size, 18);
    assert.ok(rows.every((r) => r.ok === k.ok));
  }
});

test('every model answer has a label, and every score is in range', () => {
  assert.equal(RESULTS.model.length, 96);
  for (const r of RESULTS.model) assert.ok(['right', 'wrong', 'none', 'invented'].includes(r.label));
  for (const r of [...RESULTS.constructed, ...RESULTS.model.filter((x) => x.scores)]) for (const g of GRADERS) assert.ok(r.scores[g.id] >= (g.id === 'similarity' ? -1 : 0) && r.scores[g.id] <= 1.001);
});

test('the numbers quoted in the README match the data', () => {
  const c = startCutoffs();
  const kind = (k, g) => correct(RESULTS.constructed.filter((r) => r.kind === k), g, c).n;
  assert.equal(18 - kind('changed', 'similarity'), 15);
  assert.equal(kind('short', 'similarity'), 0);
  assert.equal(kind('long', 'similarity'), 4);
  assert.equal(KINDS.filter((k) => !k.ok).reduce((n, k) => n + kind(k.id, 'judge'), 0), 54);
  const real = RESULTS.model.filter((r) => r.scores);
  assert.deepEqual([balanced(real, 'judge', c).wrong.n, balanced(real, 'judge', c).wrong.of], [26, 32]);
  assert.deepEqual([balanced(real, 'logic', c).wrong.n, balanced(real, 'logic', c).right.n], [32, 32]);
});
