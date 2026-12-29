// The guided first board as a page with ticks that stay.

import { el, rich } from './dom.js';
import { figure, stepList, tableOf } from './lesson-view.js';
import { FIRST_BOARD, PARTS } from '../content/first-board.js';
import { lessonById } from '../content/course.js';

export const boardSteps = FIRST_BOARD.reduce((n, s) => n + s.steps.length, 0);
export const boardDone = (progress) => FIRST_BOARD.flatMap((s) => s.steps.map((_, i) => `${s.id}/${i}`)).filter((k) => progress.board[k]).length;

export function firstBoard(app) {
  const { progress } = app.store;
  const bar = el('progress', { max: `${boardSteps}`, value: `${boardDone(progress)}`, 'aria-label': 'Steps done' }), count = el('span');
  const complete = (s) => s.steps.every((_, i) => app.store.progress.board[`${s.id}/${i}`]);
  const stages = FIRST_BOARD.map((s, n) => {
    const state = el('span', { class: 'state' });
    const box = el('details', { class: 'stage' }, el('summary', {}, el('h2', {}, `${n + 1}. ${s.title}`), ' ', state),
      el('p', { class: 'where' }, `In: ${s.editor}. `, el('a', { href: `#/lesson/${s.lesson}` }, `Lesson: ${lessonById(s.lesson).title}`)),
      stepList(s.steps, (i) => Boolean(app.store.progress.board[`${s.id}/${i}`]), (i, on) => {
        if (on) app.store.progress.board[`${s.id}/${i}`] = true; else delete app.store.progress.board[`${s.id}/${i}`];
        app.saved(); draw();
      }),
      s.table ? [el('h3', {}, s.tableTitle), tableOf(s.table)] : null);
    return { s, box, state };
  });
  const draw = () => {
    const done = boardDone(app.store.progress);
    bar.value = done;
    count.textContent = done === boardSteps ? 'All steps done. You have made a circuit board.' : `${done} of ${boardSteps} steps done`;
    for (const { s, box, state } of stages) {
      const n = s.steps.filter((_, i) => app.store.progress.board[`${s.id}/${i}`]).length;
      state.textContent = complete(s) ? 'done' : n ? `${n} of ${s.steps.length}` : '';
      box.classList.toggle('done', complete(s));
    }
  };
  (stages.find(({ s }) => !complete(s)) ?? stages[0]).box.open = true;
  draw();
  return [
    el('h1', { tabindex: '-1' }, 'Your first board'),
    el('p', { class: 'purpose' }, 'A 5 V LED on a board of 40 × 25 mm. It is small enough for one evening and uses every stage of the course.'),
    el('p', {}, ...rich('Do each step in KiCad 10 and tick it here. This page cannot see your KiCad, so compare the result with "You should see" yourself.')),
    figure('ledcircuit'),
    el('h2', {}, 'Parts'), tableOf(PARTS),
    el('p', {}, ...rich('**Why 330 Ω?** The supply gives 5 V and a red LED takes about 2 V. The other 3 V lie across R1: 3 V / 330 Ω ≈ 9 mA. That is bright enough and safe for a normal 5 mm LED.')),
    el('div', { class: 'tally', role: 'status' }, bar, count),
    ...stages.map((x) => x.box),
    el('h2', {}, 'What it should look like'), figure('board'),
  ];
}
