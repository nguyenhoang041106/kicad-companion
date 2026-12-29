// Starts the page and shows the right part for the address after the #.

import { el, rich } from './dom.js';
import { LESSONS, MODULES, lessonsOf, lessonById } from '../content/course.js';
import { openStore, lessonState } from '../core/progress.js';
import { firstBoard, boardDone, boardSteps } from './first-board.js';
import { lessonView } from './lesson-view.js';
import { guide } from './guide.js';
import { settingsPage, useSettings } from './settings.js';
import { trainer } from './trainer-view.js';

let storage;
try { storage = window.localStorage; } catch { storage = { getItem() { throw new Error('no storage'); }, setItem() { throw new Error('no storage'); } }; }

const $ = (id) => document.getElementById(id);
const app = { store: openStore(storage), saved, go: (hash) => { location.hash = hash; }, show };

function saved() {
  app.store.save();
  $('notice').hidden = app.store.saving;
  drawTrack();
}

const STATE = { done: 'done', begun: 'started', new: 'not started' };

/** The course as a track with one pad per lesson. Copper fills in as lessons are done. */
function track(current) {
  return MODULES.map((m) => el('section', { class: 'module' }, el('h2', {}, m.title), el('ol', { class: 'track' }, ...lessonsOf(m.id).map((l) => {
    const state = lessonState(app.store.progress, l.id);
    return el('li', { class: state }, el('a', { href: `#/lesson/${l.id}`, 'aria-current': l.id === current ? 'page' : undefined }, l.title, el('span', { class: 'hush' }, `, ${STATE[state]}`)));
  }))));
}

const currentLesson = () => location.hash.match(/^#\/lesson\/([\w-]+)$/)?.[1];
function drawTrack() { $('track').replaceChildren(...track(currentLesson())); }

function home() {
  const next = LESSONS.find((l) => lessonState(app.store.progress, l.id) !== 'done') ?? LESSONS[0];
  const done = LESSONS.filter((l) => lessonState(app.store.progress, l.id) === 'done').length;
  const begun = LESSONS.some((l) => lessonState(app.store.progress, l.id) !== 'new');
  return [
    el('h1', { tabindex: '-1' }, 'Learn to make a circuit board with KiCad 10'),
    el('p', { class: 'purpose' }, 'Read a short lesson here, do the same step in KiCad on your PC, then come back and test yourself.'),
    el('p', {}, el('a', { class: 'button', href: `#/lesson/${next.id}` }, begun ? `Continue: ${next.title}` : `Start: ${next.title}`)),
    begun ? el('p', { class: 'tally' }, el('progress', { max: `${LESSONS.length}`, value: `${done}`, 'aria-label': 'Lessons complete' }), `${done} of ${LESSONS.length} lessons complete`) : null,
    el('p', { class: 'warn' }, ...rich('This page teaches KiCad. It is **not** KiCad and cannot open or check your files. You need KiCad 10 itself, which is free from kicad.org.')),
    ...MODULES.map((m) => el('section', {}, el('h2', {}, m.title), el('p', {}, m.about), el('ol', { class: 'track' }, ...lessonsOf(m.id).map((l) => {
      const state = lessonState(app.store.progress, l.id);
      return el('li', { class: state }, el('a', { href: `#/lesson/${l.id}` }, l.title, el('span', { class: 'hush' }, `, ${STATE[state]}`)));
    })))),
    el('section', {}, el('h2', {}, 'Your first board'), el('p', {}, 'An LED board from the empty project to the finished files, step by step.'),
      el('p', {}, el('a', { class: 'button plain', href: '#/first-board' }, boardDone(app.store.progress) ? `Go on: ${boardDone(app.store.progress)} of ${boardSteps} steps done` : 'Open the walkthrough'))),
  ].filter(Boolean);
}

const missing = () => [el('h1', { tabindex: '-1' }, 'There is nothing at this address'), el('p', {}, el('a', { class: 'button', href: '#/' }, 'Go to the course'))];

const PAGES = { '': home, 'first-board': firstBoard, shortcuts: trainer, guide, settings: settingsPage };

function show(focus = true) {
  const lesson = lessonById(currentLesson());
  const name = location.hash.replace(/^#\/?/, '');
  const parts = lesson ? lessonView(lesson, app) : (Object.hasOwn(PAGES, name) ? PAGES[name] : missing)(app);
  $('main').replaceChildren(...parts);
  document.body.classList.toggle('reading', Boolean(lesson));
  const title = $('main').querySelector('h1');
  document.title = `${title.textContent} | KiCad companion`;
  for (const a of document.querySelectorAll('header nav a')) {
    const here = a.getAttribute('href') === `#/${name}` || (lesson && a.getAttribute('href') === '#/');
    if (here) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  drawTrack();
  window.scrollTo(0, 0);
  if (focus) title.focus({ preventScroll: true });
}

if (app.store.fresh && /^Mac/.test(navigator.platform ?? '')) app.store.progress.settings.mac = true;
useSettings(app.store.progress.settings);
window.addEventListener('hashchange', () => show());
// A second tab may have saved something in the meantime.
const catchUp = () => { if (app.store.reload()) { useSettings(app.store.progress.settings); drawTrack(); } };
window.addEventListener('storage', catchUp);
window.addEventListener('focus', catchUp);
$('notice').hidden = app.store.saving;
show(false);
