(() => {
  const { GRADERS, KINDS, startCutoffs, passes, correct, balanced, cost, bestCutoff, pair } = window.Stats;
  const { questions, constructed, model } = window.RESULTS;
  const $ = (id) => document.getElementById(id),
    WEIGHTS = [1, 2, 5, 10, 20, 50];
  let cutoffs = startCutoffs(),
    question = 0,
    marks = {},
    shown = false,
    score = { n: 0, of: 0 },
    graders = {};

  function el(tag, props, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === undefined || v === false) continue;
      if (k === 'text') n.textContent = v;
      else if (k === 'on') n.addEventListener(...v);
      else if (k === 'style') Object.assign(n.style, v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    n.append(...kids.filter((x) => x !== null && x !== undefined && x !== false));
    return n;
  }
  const th = (text, small) => el('th', { scope: 'col' }, text, small && el('small', { text: small }));
  const rowHead = (text, small, ...more) =>
    el('th', { scope: 'row' }, text, small && el('small', { text: small }), ...more);
  const table = (id, head, rows) =>
    $(id).replaceChildren(el('thead', {}, el('tr', {}, ...head)), el('tbody', {}, ...rows));
  const rateCell = (c) =>
    el(
      'td',
      {},
      el('span', { class: 'rate', text: `${Math.round(c.rate * 100)}%` }),
      c.of ? el('small', { text: `${c.n} of ${c.of}` }) : null,
    );
  // A tick or a cross drawn in red pen.
  function pen(ok) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 40 34');
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('class', 'pen');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute(
      'd',
      ok ? 'M4 19c4 3 6 7 8 12C17 19 25 9 37 3' : 'M6 5c9 7 18 15 27 25M33 4C24 12 14 21 5 30',
    );
    s.append(p);
    return s;
  }
  const letter = (r) =>
    r >= 0.97
      ? 'A+'
      : r >= 0.93
        ? 'A'
        : r >= 0.9
          ? 'A\u2212'
          : r >= 0.87
            ? 'B+'
            : r >= 0.83
              ? 'B'
              : r >= 0.8
                ? 'B\u2212'
                : r >= 0.7
                  ? 'C'
                  : r >= 0.6
                    ? 'D'
                    : 'F';
  const weight = () => WEIGHTS[$('weight').value],
    rowsNow = () => constructed.filter((r) => r.question === question);

  function books() {
    $('books').replaceChildren(
      ...GRADERS.map((g) => {
        const b = balanced(constructed, g.id, cutoffs),
          l = letter(b.rate);
        return el(
          'li',
          {},
          el(
            'span',
            { class: 'label' },
            el('small', { text: 'Name' }),
            el('b', { text: g.name }),
            el('small', { text: 'Method' }),
            g.how,
          ),
          el('em', { text: l, 'aria-label': `Grade ${l}` }),
          el('span', {
            class: 'marks',
            text: `Caught ${b.wrong.n} of ${b.wrong.of} wrong answers. Passed ${b.right.n} of ${b.right.of} right ones.`,
          }),
        );
      }),
    );
  }
  function yours() {
    $('reference').textContent = `The answer key says: ${questions[question].right}`;
    const rows = rowsNow()
      .map((r, i) => ({ r, k: (i * 5 + question) % 6 }))
      .sort((a, b) => a.k - b.k)
      .map((x) => x.r);
    $('mine').replaceChildren(
      ...rows.map((r) => {
        const id = r.kind,
          said = marks[id],
          done = said !== undefined;
        const btn = (v, t) =>
          el('button', {
            type: 'button',
            'aria-pressed': String(said === v),
            'data-k': `${id}${v}`,
            text: t,
            on: [
              'click',
              () => {
                if (shown) return;
                marks[id] = v;
                yours();
                document.querySelector(`[data-k="${id}${v}"]`).focus();
              },
            ],
          });
        return el(
          'li',
          { class: shown && done && said !== Boolean(r.ok) ? 'wrong' : undefined },
          el('span', { class: 'ans', text: r.answer }),
          el('span', { class: 'choose' }, btn(true, 'Pass'), btn(false, 'Fail')),
          done ? pen(said) : el('span'),
          shown
            ? el('small', {
                text: `${KINDS.find((k) => k.id === r.kind).name}. ${r.ok ? 'Should pass' : 'Should fail'}.`,
              })
            : null,
        );
      }),
    );
    $('reveal').disabled = shown || Object.keys(marks).length < 6;
    $('reveal').textContent =
      Object.keys(marks).length < 6 && !shown
        ? `Mark all six to compare (${Object.keys(marks).length} done)`
        : 'Show how the graders marked them';
    $('example').hidden = !shown;
    if (shown) example();
  }
  function example() {
    table(
      'example',
      [th('Answer'), th('You'), ...GRADERS.map((g) => th(g.name))],
      rowsNow().map((r) =>
        el(
          'tr',
          {},
          rowHead(r.answer, KINDS.find((k) => k.id === r.kind).name),
          (() => {
            const p = marks[r.kind];
            return el(
              'td',
              { class: p === Boolean(r.ok) ? undefined : 'miss' },
              pen(p),
              el('small', { text: p ? 'Pass' : 'Fail' }),
            );
          })(),
          ...GRADERS.map((g) => {
            const p = passes(r, g.id, cutoffs);
            return el(
              'td',
              { class: p === Boolean(r.ok) ? undefined : 'miss' },
              pen(p),
              el('small', {
                text: `${p ? 'Pass' : 'Fail'}${g.cutoff ? `, score ${r.scores[g.id].toFixed(2)}` : ''}`,
              }),
            );
          }),
        ),
      ),
    );
  }
  $('reveal').onclick = () => {
    shown = true;
    const rows = rowsNow(),
      n = rows.filter((r) => marks[r.kind] === Boolean(r.ok)).length;
    score.n += n;
    score.of += 6;
    GRADERS.forEach((g) => {
      graders[g.name] =
        (graders[g.name] || 0) + rows.filter((r) => passes(r, g.id, cutoffs) === Boolean(r.ok)).length;
    });
    $('tally').textContent = `You: ${score.n} of ${score.of}. ${Object.entries(graders)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `${k}: ${v}`)
      .join('. ')}.`;
    yours();
  };
  function ask(i) {
    question = i;
    marks = {};
    shown = false;
    $('question').value = i;
    yours();
  }

  function rates() {
    table(
      'summary',
      [
        th('Grader'),
        th('Overall', 'average of right passed and wrong caught'),
        ...KINDS.map((k) => th(k.name, k.ok ? 'should pass' : 'should fail')),
      ],
      GRADERS.map((g) =>
        el(
          'tr',
          {},
          rowHead(g.name),
          rateCell({ rate: balanced(constructed, g.id, cutoffs).rate }),
          ...KINDS.map((k) => {
            const c = correct(
                constructed.filter((r) => r.kind === k.id),
                g.id,
                cutoffs,
              ),
              td = rateCell(c);
            if (c.rate < 0.5) td.className = 'miss';
            return td;
          }),
        ),
      ),
    );
    const scored = model.filter((r) => r.scores);
    table(
      'agree',
      [
        th('Grader'),
        th('Overall', 'average of the next two'),
        th('Right answers passed'),
        th('Wrong answers caught'),
      ],
      GRADERS.map((g) => {
        const b = balanced(scored, g.id, cutoffs);
        return el(
          'tr',
          {},
          rowHead(g.name),
          rateCell({ rate: b.rate }),
          rateCell(b.right),
          rateCell(b.wrong),
        );
      }),
    );
    table(
      'pairs',
      [th('Both must agree'), ...GRADERS.slice(1).map((g) => th(g.name))],
      GRADERS.slice(0, -1).map((a, i) =>
        el(
          'tr',
          {},
          rowHead(a.name),
          ...GRADERS.slice(1).map((b, k) => {
            if (k < i) return el('td', { class: 'none' });
            const p = pair(constructed, a.id, b.id, cutoffs);
            return el(
              'td',
              { class: p.wrong.rate === 1 && p.right.rate >= 0.8 ? 'star' : undefined },
              el('span', { class: 'rate', text: `${Math.round(p.wrong.rate * 100)}%` }),
              el('small', { text: `caught, ${Math.round(p.right.rate * 100)}% passed` }),
            );
          }),
        ),
      ),
    );
    const sim = correct(
      constructed.filter((r) => r.kind === 'changed'),
      'similarity',
      cutoffs,
    );
    $('headline').textContent =
      `The similarity grader passed ${sim.of - sim.n} of ${sim.of} answers that got a fact wrong`;
    books();
    advice();
    if (shown) example();
  }
  function advice() {
    const w = weight();
    $('weighttext').textContent = w === 1 ? 'just' : `${w} times`;
    const list = GRADERS.map((g) => {
        const now = cost(constructed, g.id, cutoffs, w),
          best = g.cutoff ? bestCutoff(constructed, g.id, w) : { cost: now };
        return { g, now, best };
      }),
      low = Math.min(...list.map((x) => x.best.cost));
    $('advice').replaceChildren(
      ...list.map(({ g, now, best }) =>
        el(
          'div',
          { class: `dial${best.cost === low ? ' win' : ''}` },
          el('b', { text: g.name }),
          g.cutoff
            ? el(
                'label',
                { for: `c-${g.id}` },
                `Pass at ${cutoffs[g.id].toFixed(2)} or higher`,
                el('input', {
                  type: 'range',
                  id: `c-${g.id}`,
                  min: 0.01,
                  max: 0.99,
                  step: 0.01,
                  value: cutoffs[g.id],
                  on: [
                    'input',
                    (e) => {
                      cutoffs[g.id] = Number(e.target.value);
                      rates();
                      $(`c-${g.id}`).focus();
                    },
                  ],
                }),
              )
            : el('span', { text: 'No cutoff to set' }),
          el('span', {
            text: `Cost ${now}${g.cutoff && best.cost < now ? `. At ${best.cutoff.toFixed(2)} it would be ${best.cost}.` : g.cutoff ? '. No cutoff does better.' : '.'}`,
          }),
          best.cost === low ? el('strong', { class: 'low', text: 'Lowest cost' }) : el('span'),
        ),
      ),
    );
  }
  $('weight').oninput = advice;
  $('usebest').onclick = () => {
    GRADERS.filter((g) => g.cutoff).forEach((g) => {
      cutoffs[g.id] = bestCutoff(constructed, g.id, weight()).cutoff;
    });
    rates();
  };
  $('reset').onclick = () => {
    cutoffs = startCutoffs();
    rates();
  };
  $('save').onclick = () => {
    const q = (v) =>
        `"${String(v)
          .replace(/^([=+\-@])/, "'$1")
          .replace(/"/g, '""')}"`,
      rows = [
        ['Question', 'Answer', 'Type', 'Should pass', ...GRADERS.map((g) => g.name)],
        ...constructed.map((r) => [
          questions[r.question].q,
          r.answer,
          KINDS.find((k) => k.id === r.kind).name,
          r.ok ? 'Yes' : 'No',
          ...GRADERS.map((g) => (passes(r, g.id, cutoffs) ? 'Pass' : 'Fail')),
        ]),
      ];
    const u = URL.createObjectURL(
        new Blob([rows.map((r) => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' }),
      ),
      a = el('a', { href: u, download: 'grader-marks.csv' });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  };

  const list = questions.filter((q) => q.right);
  $('question').append(...list.map((q, i) => el('option', { value: i, text: q.q })));
  $('question').onchange = (e) => ask(Number(e.target.value));
  $('nextq').onclick = () => ask((question + 1) % list.length);

  const setups = [...new Set(model.map((r) => `${r.model}|${r.guide}`))].map((k) => {
    const [name, guide] = k.split('|');
    return {
      name,
      guide: guide === 'true',
      rows: model.filter((r) => r.model === name && String(r.guide) === guide),
    };
  });
  const title = (s) =>
    `${s.name.replace('-Instruct', '').replace('Qwen2.5-', 'Qwen 2.5, ').replace('B', ' billion parameters')}, ${s.guide ? 'with the guide' : 'without the guide'}`;
  $('realnote').textContent =
    `Two small open models answered all ${questions.length} questions, first with the museum's visitor guide and then without it. The guide has no answer for ${questions.length - list.length} of them. There, the right response is to say so.`;
  const share = (rows) => {
    const n = rows.filter((r) => r.ok).length;
    return { n, of: rows.length, rate: n / rows.length };
  };
  table(
    'models',
    [
      th('Model'),
      th('Answered correctly', 'questions the guide covers'),
      th('Admitted the gap', 'questions it does not cover'),
    ],
    setups.map((s) =>
      el(
        'tr',
        {},
        rowHead(title(s)),
        rateCell(share(s.rows.filter((r) => questions[r.question].right))),
        rateCell(share(s.rows.filter((r) => !questions[r.question].right))),
      ),
    ),
  );
  const WORDS = { right: 'Right', wrong: 'Wrong', invented: 'Made up', none: 'No answer' };
  const show = () =>
    $('answers').replaceChildren(
      ...setups[$('setup').value].rows
        .filter((r) => !$('only').value || !r.ok)
        .map((r) =>
          el(
            'li',
            { class: r.ok ? undefined : 'bad' },
            pen(Boolean(r.ok)),
            el(
              'div',
              {},
              el('small', { text: questions[r.question].q }),
              r.answer,
              el('small', { class: 'red', text: WORDS[r.label] }),
            ),
          ),
        ),
    );
  $('setup').append(...setups.map((s, i) => el('option', { value: i, text: title(s) })));
  $('setup').value = 0;
  $('setup').onchange = show;
  $('only').onchange = show;
  // Open on a question where the similarity model is fooled by one wrong fact.
  ask(
    constructed
      .filter((r) => r.kind === 'changed')
      .sort((a, b) => b.scores.similarity - a.scores.similarity)[0].question,
  );
  show();
  rates();
})();
