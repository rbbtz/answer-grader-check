(function () {
  const { GRADERS, KINDS, startCutoffs, passes, correct, balanced } = window.Stats;
  const { questions, constructed, model } = window.RESULTS;
  const $ = (id) => document.getElementById(id);
  let cutoffs = startCutoffs();
  let question = 0;

  function el(tag, props, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === undefined || v === false) continue;
      if (k === 'text') n.textContent = v; else if (k === 'on') n.addEventListener(...v); else if (k === 'style') Object.assign(n.style, v); else n.setAttribute(k, v === true ? '' : v);
    }
    n.append(...kids.filter((x) => x !== null && x !== undefined && x !== false));
    return n;
  }
  const th = (text, small) => el('th', { scope: 'col' }, text, small && el('small', { text: small }));
  const rowHead = (text, small, ...more) => el('th', { scope: 'row' }, text, small && el('small', { text: small }), ...more);
  const table = (id, head, rows) => $(id).replaceChildren(el('thead', {}, el('tr', {}, ...head)), el('tbody', {}, ...rows));
  const rateCell = (c) => el('td', {}, el('span', { class: 'rate', text: `${Math.round(c.rate * 100)}%` }), c.of ? el('small', { text: `${c.n} of ${c.of}` }) : null, el('span', { class: 'bar' }, el('i', { style: { width: `${c.rate * 100}%` } })));

  function example() {
    $('reference').textContent = `Right answer: ${questions[question].right}`;
    table('example', [th('Answer to grade'), ...GRADERS.map((g) => th(g.name))], constructed.filter((r) => r.question === question).map((r) => el('tr', {},
      rowHead(r.answer, `${KINDS.find((k) => k.id === r.kind).name}`),
      ...GRADERS.map((g) => { const p = passes(r, g.id, cutoffs); return el('td', { class: p === Boolean(r.ok) ? undefined : 'miss' }, p ? 'Pass' : 'Fail', g.cutoff ? el('small', { text: `score ${r.scores[g.id].toFixed(2)}` }) : null, p === Boolean(r.ok) ? null : el('small', { text: 'mistake' })); }))));
  }

  function rates() {
    for (const g of GRADERS) {
      const cells = document.querySelector(`[data-row="${g.id}"]`);
      while (cells.children.length > 1) cells.lastChild.remove();
      cells.append(rateCell({ rate: balanced(constructed, g.id, cutoffs).rate }), ...KINDS.map((k) => rateCell(correct(constructed.filter((r) => r.kind === k.id), g.id, cutoffs))));
      if (g.cutoff) $(`v-${g.id}`).textContent = `Pass at ${cutoffs[g.id].toFixed(2)} or higher`;
    }
    const scored = model.filter((r) => r.scores);
    table('agree', [th('Grader'), th('Overall', 'average of the next two'), th('Right answers passed'), th('Wrong answers caught')], GRADERS.map((g) => {
      const b = balanced(scored, g.id, cutoffs);
      return el('tr', {}, rowHead(g.name), rateCell({ rate: b.rate }), rateCell(b.right), rateCell(b.wrong));
    }));
    const sim = correct(constructed.filter((r) => r.kind === 'changed'), 'similarity', cutoffs);
    $('headline').textContent = `A similarity grader passed ${sim.of - sim.n} of ${sim.of} answers that got a fact wrong`;
    example();
  }

  table('summary', [th('Grader'), th('Overall', 'average of right passed and wrong caught'), ...KINDS.map((k) => th(k.name, k.ok ? 'should pass' : 'should fail'))],
    GRADERS.map((g) => el('tr', { 'data-row': g.id }, rowHead(g.name, g.how, g.cutoff && el('label', { for: `c-${g.id}` }, el('small', { id: `v-${g.id}` })),
      g.cutoff && el('input', { type: 'range', id: `c-${g.id}`, min: 0.05, max: 0.99, step: 0.01, value: g.cutoff, on: ['input', (e) => { cutoffs[g.id] = Number(e.target.value); rates(); }] })))));
  $('reset').addEventListener('click', () => { cutoffs = startCutoffs(); for (const k in cutoffs) $(`c-${k}`).value = cutoffs[k]; rates(); });

  const list = questions.filter((q) => q.right);
  $('question').append(...list.map((q, i) => el('option', { value: i, text: q.q })));
  $('question').addEventListener('change', (e) => { question = Number(e.target.value); example(); });
  // Open on a question where the similarity model is fooled by one wrong fact.
  question = constructed.filter((r) => r.kind === 'changed').sort((a, b) => b.scores.similarity - a.scores.similarity)[0].question;
  $('question').value = question;

  const setups = [...new Set(model.map((r) => `${r.model}|${r.guide}`))].map((k) => { const [name, guide] = k.split('|'); return { name, guide: guide === 'true', rows: model.filter((r) => r.model === name && String(r.guide) === guide) }; });
  const title = (s) => `${s.name.replace('-Instruct', '').replace('Qwen2.5-', 'Qwen 2.5, ').replace('B', ' billion parameters')}, ${s.guide ? 'with the guide' : 'without the guide'}`;
  $('realnote').textContent = `Two small open models answered all ${questions.length} questions, first with the museum's visitor guide and then without it. The guide has no answer for ${questions.length - list.length} of them. There, the right response is to say so.`;
  const share = (rows) => { const n = rows.filter((r) => r.ok).length; return { n, of: rows.length, rate: n / rows.length }; };
  table('models', [th('Model'), th('Answered correctly', 'questions the guide covers'), th('Admitted the gap', 'questions it does not cover')], setups.map((s) => el('tr', {}, rowHead(title(s)), rateCell(share(s.rows.filter((r) => questions[r.question].right))), rateCell(share(s.rows.filter((r) => !questions[r.question].right))))));
  const WORDS = { right: 'Right', wrong: 'Wrong', invented: 'Made up', none: 'No answer' };
  const show = (i) => $('answers').replaceChildren(...setups[i].rows.map((r) => el('li', { class: r.ok ? undefined : 'bad' }, el('b', { text: WORDS[r.label] }), el('div', {}, el('small', { text: questions[r.question].q }), r.answer))));
  $('setup').append(...setups.map((s, i) => el('option', { value: i, text: title(s) })));
  $('setup').addEventListener('change', (e) => show(Number(e.target.value)));
  show(0); rates();
})();
