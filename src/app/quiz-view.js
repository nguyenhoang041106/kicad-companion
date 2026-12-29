// The quiz under each lesson.

import { el, rich } from './dom.js';
import { QUIZZES } from '../content/quizzes.js';
import { paper, recordQuiz } from '../core/quiz.js';
import { PASS } from '../core/progress.js';

export function quizView(lesson, app) {
  const box = el('section', { class: 'quiz' });
  const best = () => { const q = app.store.progress.quiz[lesson.id]; return q ? `Your best result: ${q.best} of ${q.of}.` : `${Math.ceil(PASS * QUIZZES[lesson.id].length)} right answers complete the lesson.`; };
  const draw = () => {
    const questions = paper(QUIZZES[lesson.id]);
    const result = el('p', { class: 'says', role: 'status', tabindex: '-1' }, best());
    const picked = questions.map(() => null);
    const cards = questions.map((q, n) => {
      const why = el('p', { class: 'answer', hidden: true });
      const options = q.options.map((option) => {
        const input = el('input', { type: 'radio', name: `q-${lesson.id}-${n}`, onchange: () => { picked[n] = option; } });
        return { option, input, label: el('label', { class: 'option' }, input, el('span', {}, ...rich(option))) };
      });
      return { q, why, options, node: el('fieldset', {}, el('legend', {}, `${n + 1}. `, ...rich(q.q)), ...options.map((o) => o.label), why) };
    });
    const check = el('button', { type: 'button', onclick: () => {
      const open = picked.filter((p) => p === null).length;
      if (open) { result.textContent = `${open} ${open === 1 ? 'question is' : 'questions are'} still open.`; cards[picked.indexOf(null)].options[0].input.focus(); return; }
      let right = 0;
      cards.forEach((c, n) => {
        const good = picked[n] === c.q.right;
        if (good) right += 1;
        for (const o of c.options) {
          o.input.disabled = true;
          if (o.option === c.q.right) o.label.classList.add('right'); else if (o.option === picked[n]) o.label.classList.add('wrong');
        }
        c.why.replaceChildren(el('b', {}, good ? 'Right. ' : 'Not quite. '), ...rich(good ? '' : `The answer is: ${c.q.right}. `), ...rich(c.q.why));
        c.why.hidden = false;
      });
      recordQuiz(app.store.progress, lesson.id, right, cards.length);
      app.saved();
      result.textContent = `${right} of ${cards.length} right. ${right / cards.length >= PASS ? 'Lesson complete.' : 'Read the explanations and try again.'}`;
      check.hidden = true; again.hidden = false;
      result.focus();
    } }, 'Check my answers');
    const again = el('button', { type: 'button', class: 'plain', hidden: true, onclick: () => { draw(); box.querySelector('input').focus(); } }, 'Try again');
    box.replaceChildren(el('h2', {}, 'Test yourself'), ...cards.map((c) => c.node), el('div', { class: 'row' }, check, again), result);
  };
  draw();
  return box;
}
