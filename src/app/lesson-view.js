// One lesson as a page.

import { el, rich, drawing, keycaps, menu } from './dom.js';
import { FIGURES } from '../draw/figures.js';
import { LABS } from './labs.js';
import { quizView } from './quiz-view.js';
import { LESSONS, MODULES } from '../content/course.js';

function block(b) {
  if (b.h) return el('h2', {}, b.h);
  if (b.p) return el('p', {}, ...rich(b.p));
  if (b.warn) return el('p', { class: 'warn' }, ...rich(b.warn));
  if (b.ul) return el('ul', {}, ...b.ul.map((x) => el('li', {}, ...rich(x))));
  if (b.ol) return el('ol', {}, ...b.ol.map((x) => el('li', {}, ...rich(x))));
  if (b.table) return tableOf(b.table);
  if (b.fig) return figure(b.fig);
  if (b.lab) return LABS[b.lab]();
  throw new Error(`unknown block ${Object.keys(b)}`);
}

export function tableOf({ head, rows }) {
  return el('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': `Table: ${head.join(', ')}` }, el('table', {}, el('thead', {}, el('tr', {}, ...head.map((h) => el('th', { scope: 'col' }, h)))), el('tbody', {}, ...rows.map((r) => el('tr', {}, ...r.map((c) => el('td', {}, ...rich(c))))))));
}

export function figure(id) {
  const { svg, caption } = FIGURES[id];
  return el('figure', {}, drawing(svg()), el('figcaption', {}, caption));
}

/** A tickable list of things to do in KiCad itself. */
export function stepList(steps, isDone, setDone) {
  return el('ol', { class: 'steps' }, ...steps.map((s, i) => {
    const input = el('input', { type: 'checkbox', checked: isDone(i), onchange: () => setDone(i, input.checked) });
    return el('li', {}, el('label', {}, input, el('span', { class: 'do' }, ...rich(s.do))),
      s.key || s.menu ? el('p', { class: 'how' }, s.menu ? menu(s.menu) : null, s.menu && s.key ? ' or ' : null, s.key ? keycaps(s.key) : null) : null,
      s.why ? el('p', { class: 'why' }, ...rich(s.why)) : null,
      s.see ? el('p', { class: 'see' }, el('b', {}, 'You should see: '), ...rich(s.see)) : null);
  }));
}

export function lessonView(lesson, app) {
  const { store } = app;
  const at = LESSONS.indexOf(lesson), next = LESSONS[at + 1], before = LESSONS[at - 1];
  const module = MODULES.find((m) => m.id === lesson.module);
  return [
    el('p', { class: 'where' }, `${module.title}, lesson ${at + 1} of ${LESSONS.length}`),
    el('h1', { tabindex: '-1' }, lesson.title),
    el('p', { class: 'purpose' }, ...rich(lesson.purpose)),
    el('div', { class: 'goals' }, el('p', {}, 'After this lesson you can:'), el('ul', {}, ...lesson.goals.map((g) => el('li', {}, g)))),
    ...lesson.blocks.map(block),
    el('h2', {}, 'Common mistakes'),
    el('div', { class: 'mistakes' }, ...lesson.mistakes.map((m) => el('details', {}, el('summary', {}, ...rich(m.what)), m.see ? el('p', {}, el('b', {}, 'What happens: '), ...rich(m.see)) : null, el('p', {}, el('b', {}, 'Do this: '), ...rich(m.fix))))),
    el('h2', {}, 'Now do it in KiCad'),
    el('p', {}, 'This page cannot see your KiCad. Tick each step yourself when it is done.'),
    stepList(lesson.steps, (i) => Boolean(store.progress.steps[`${lesson.id}/${i}`]), (i, on) => {
      if (on) store.progress.steps[`${lesson.id}/${i}`] = true; else delete store.progress.steps[`${lesson.id}/${i}`];
      app.saved();
    }),
    quizView(lesson, app),
    el('p', { class: 'sources' }, 'Checked against: ', ...lesson.sources.flatMap((s, i) => [i ? '; ' : '', el('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer' }, s.title)]), '. These links open the official manual and need the internet.'),
    el('nav', { class: 'turn', 'aria-label': 'Next and previous lesson' },
      before ? el('a', { href: `#/lesson/${before.id}` }, `Back: ${before.title}`) : el('span'),
      next ? el('a', { class: 'button', href: `#/lesson/${next.id}`, onclick: () => { store.progress.read[lesson.id] = true; app.saved(); } }, `Next: ${next.title}`) : el('a', { class: 'button', href: '#/' }, 'Back to the course')),
  ];
}
