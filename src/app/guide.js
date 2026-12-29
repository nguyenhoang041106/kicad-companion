// The guide inside the page, and the glossary.

import { el, keycaps, rich } from './dom.js';
import { GLOSSARY } from '../content/glossary.js';
import { lessonById } from '../content/course.js';

export function guide() {
  const list = el('dl', { class: 'glossary' }), search = el('input', { type: 'search', id: 'word-search', autocomplete: 'off', oninput: () => fill() });
  function fill() {
    const words = search.value.trim().toLowerCase();
    const found = GLOSSARY.filter(([word, meaning]) => `${word} ${meaning}`.toLowerCase().includes(words));
    list.replaceChildren(...found.flatMap(([word, meaning, lesson]) => [el('dt', {}, word), el('dd', {}, meaning, ' ', el('a', { href: `#/lesson/${lesson}` }, lessonById(lesson).title))]));
    if (!found.length) list.replaceChildren(el('dt', {}, 'Nothing found'), el('dd', {}, 'Try a shorter word.'));
  }
  fill();
  return [
    el('h1', { tabindex: '-1' }, 'Guide'),
    el('p', { class: 'purpose' }, 'KiCad on one half of the screen, this page on the other. That is how it works best.'),
    el('h2', {}, 'A good way through'),
    el('ol', {}, ...['Read one lesson and play with its exercise.', 'Do the steps under "Now do it in KiCad" in KiCad itself, and tick them.', 'Take the quiz. Four of five right answers complete the lesson.', 'Spend five minutes a day in the shortcut trainer. Start with the set "First board".', 'After lesson 7, or whenever you like, start **Your first board** and do it from the empty project to the finished files.'].map((x) => el('li', {}, ...rich(x)))),
    el('h2', {}, 'What this page can and cannot do'),
    el('ul', {}, ...[
      'It explains KiCad 10. It is **not** KiCad, it does not run KiCad, and it cannot open or check your files.',
      'The exercises are small simulations written for this page. They follow the rules in the manual, but the real program knows many more.',
      'You tick the steps yourself. The page has no way to see whether they worked.',
      'Menus and keys come from the official manuals for KiCad 10.0. If your screen shows something else, believe your screen and open the manual through the link under the lesson.',
      'Numbers such as 0.2 mm clearance are comfortable values for common makers. The page of your own maker decides.',
      'It works without the internet and sends nothing anywhere.',
    ].map((x) => el('li', {}, ...rich(x)))),
    el('h2', {}, 'In the trainer'),
    el('ul', {}, el('li', {}, 'Press the real key. ', keycaps('Esc'), ' shows the answer, ', keycaps('Tab'), ' leaves the field.'), el('li', {}, 'If Telex or VNI typing is on, letters may come out changed. Switch it off for the trainer and for KiCad.'), el('li', {}, 'On a phone you choose from four answers.')),
    el('h2', {}, 'Words'),
    el('p', {}, el('label', { for: 'word-search' }, 'Search the glossary '), search),
    list,
  ];
}
