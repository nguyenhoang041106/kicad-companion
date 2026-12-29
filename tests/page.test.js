import test from 'node:test';
import assert from 'node:assert/strict';
import { QUIZZES } from '../src/content/quizzes.js';
import { SHORTCUTS } from '../src/content/shortcuts.js';
import { openPage } from './helpers-page.js';
import { LESSONS } from '../src/content/course.js';

test('opens without an error and without the network', () => {
  const page = openPage();
  assert.deepEqual([page.errors, page.loads], [[], []]);
  assert.match(page.text('main'), /It is not KiCad/);
  assert.equal(page.all('main .track li').length, LESSONS.length);
  for (const node of page.all('[src], link')) assert.fail(`the page loads ${node.outerHTML}`);
});

test('every lesson opens and shows its parts', () => {
  const page = openPage();
  for (const l of LESSONS) {
    page.go(`#/lesson/${l.id}`);
    assert.equal(page.text('main h1'), l.title);
    assert.equal(page.document.activeElement, page.one('main h1'));
    assert.equal(page.all('main .steps > li').length, l.steps.length);
    assert.equal(page.all('main .mistakes details').length, l.mistakes.length);
    assert.doesNotMatch(page.text('main'), /undefined|\[\[|\*\*|\w`|\{[A-Z]\w+ >/, l.id);
    assert.equal(page.one('#track a[aria-current]').getAttribute('href'), `#/lesson/${l.id}`);
  }
  assert.deepEqual(page.errors, []);
});

test('an unknown address says so', () => {
  const page = openPage({ hash: '#/lesson/nothing' });
  assert.match(page.text('main'), /nothing at this address/);
});

test('ticked steps are kept', () => {
  const page = openPage({ hash: `#/lesson/${LESSONS[0].id}` });
  page.tick(page.all('.steps input')[1]);
  assert.deepEqual(page.progress().steps, { [`${LESSONS[0].id}/1`]: true });
  page.go('#/'); page.go(`#/lesson/${LESSONS[0].id}`);
  assert.deepEqual(page.all('.steps input').map((i) => i.checked), page.all('.steps input').map((_, i) => i === 1));
  assert.ok(page.one('#track li.begun'));
  page.tick(page.all('.steps input')[1], false);
  assert.deepEqual(page.progress().steps, {});
});

test('works and warns when the browser refuses to save', () => {
  const page = openPage({ blocked: true, hash: '#/lesson/erc' });
  assert.equal(page.one('#notice').hidden, false);
  page.tick(page.one('.steps input'));
  assert.deepEqual(page.errors, []);
});

test('the junction exercise', () => {
  const page = openPage({ hash: '#/lesson/wiring' });
  assert.match(page.text('.lab .says'), /^4 nets: A \+ B, C \+ D, E, F\./);
  page.tick(page.one('.lab input[type=checkbox]'));
  assert.match(page.text('.lab .says'), /^3 nets: A \+ B \+ C \+ D, E, F\./);
  const slider = page.one('.lab input[type=range]');
  slider.value = '15'; slider.dispatchEvent(new page.window.Event('input'));
  assert.match(page.text('.lab .says'), /E, F/);
  slider.value = '20'; slider.dispatchEvent(new page.window.Event('input'));
  assert.equal(page.text('.lab .says'), '2 nets: A + B + C + D, E + F.');
});

test('the ERC exercise', () => {
  const page = openPage({ hash: '#/lesson/erc' });
  const box = (words) => page.all('.faults label').find((l) => l.textContent.includes(words)).querySelector('input');
  assert.match(page.text('.lab .says'), /^2 errors, 0 warnings/);
  page.tick(box('PWR_FLAG on +5V'), false); page.tick(box('PWR_FLAG on GND'), false);
  assert.match(page.text('.lab .says'), /^0 errors, 0 warnings/);
  page.tick(box('wrong way'), true);
  assert.match(page.text('.lab .says'), /wrong way round and will stay dark/);
  page.tick(box('Two PWR_FLAGs'), true);
  assert.match(page.text('.violations'), /Conflict problem between pins/);
  page.tick(box('No PWR_FLAG on +5V'), true);
  assert.equal(box('Two PWR_FLAGs').checked, false);
});

const slide = (page, input, value) => { input.value = `${value}`; input.dispatchEvent(new page.window.Event('input')); };

test('the clearance and width exercises', () => {
  const page = openPage({ hash: '#/lesson/boardsetup' });
  const [clearance, width] = page.all('.lab');
  const says = (l) => l.querySelector('.says').textContent;
  assert.match(says(clearance), /^Needed: 0\.20 mm, the board minimum wins\. This is a clearance violation/);
  const dials = clearance.querySelectorAll('input');
  slide(page, dials[2], 0.2);
  assert.match(says(clearance), /This is allowed/);
  slide(page, dials[1], 0.4);
  assert.match(says(clearance), /^Needed: 0\.40 mm, the net class wins\. This is a clearance violation/);
  assert.equal(says(width), 'At least 0.30 mm wide');
  page.tick(width.querySelector('input[type=checkbox]'), true);
  assert.equal(says(width), 'At least 0.15 mm wide');
});

test('the placement exercise ends at the shortest tracks', () => {
  const page = openPage({ hash: '#/lesson/placement' });
  assert.match(page.text('.lab .says'), /You can do better/);
  page.button('Turn R1').click();
  assert.match(page.text('.lab .says'), /You can do better/);
  page.button('Turn D1').click();
  assert.match(page.text('.lab .says'), /^Tracks to draw: 13\.3 mm\. This is the shortest/);
});

test('the zone exercise: a moved pad needs a new fill', () => {
  const page = openPage({ hash: '#/lesson/zones' });
  assert.match(page.text('.lab .says'), /only an outline/);
  page.button('Fill the zone').click();
  assert.match(page.text('.lab .says'), /Four spokes/);
  slide(page, page.one('.lab input[type=range]'), 9);
  assert.match(page.text('.lab .says'), /out of date/);
  page.button('Fill the zone').click();
  page.tick(page.all('.lab input[type=checkbox]')[1], false);
  assert.match(page.text('.lab .says'), /old settings/);
  page.button('Fill the zone').click();
  assert.match(page.text('.lab .says'), /no net/);
});

test('the DRC exercise', () => {
  const page = openPage({ hash: '#/lesson/drc' });
  const box = (words) => page.all('.faults label').find((l) => l.textContent.includes(words)).querySelector('input');
  assert.equal(page.text('.lab .says'), '2 reports');
  page.tick(box('squeezed'), false); page.tick(box('No track'), false);
  assert.match(page.text('.lab .says'), /This board can be made/);
  page.tick(box('screw head'), true);
  assert.match(page.text('.lab .says'), /the check cannot know that/);
  page.tick(box('board edge'), true); page.tick(box('No track'), true);
  assert.equal(box('board edge').checked, false);
  assert.match(page.text('.violations'), /Missing connection between items \(net LED_A\)/);
});

test('the export exercise', () => {
  const page = openPage({ hash: '#/lesson/gerbers' });
  const layer = (name) => page.all('.lab label').find((l) => l.textContent.trim() === name).querySelector('input');
  const before = page.one('.lab svg').innerHTML;
  page.tick(layer('Drill files'), true);
  assert.equal(page.one('.lab svg').innerHTML, before); // the first export has no holes
  page.button('The zone was not filled').click();
  assert.match(page.text('.lab .says'), /^No, look again/);
  assert.equal(page.button('Next export').hidden, true);
  for (const answer of ['The drill files', 'The board outline', 'The zone', 'The front mask', 'The print']) {
    page.button(answer).click();
    assert.match(page.text('.lab .says'), /^Right/);
    page.button('Next export').click();
  }
  assert.match(page.text('.lab .says'), /^Export 1 of 5/);
});

test('the first board keeps its ticks and opens at the next stage', () => {
  const page = openPage({ hash: '#/first-board' });
  assert.match(page.text('.tally'), /^0 of \d+ steps done$/);
  assert.equal(page.all('.stage').length, 12);
  for (const box of page.all('.stage')[0].querySelectorAll('input')) page.tick(box, true);
  assert.match(page.text('.stage summary'), /done$/);
  page.go('#/'); page.go('#/first-board');
  assert.match(page.text('.tally'), /^2 of/);
  assert.deepEqual(page.all('.stage').map((s) => s.open).indexOf(true), 1);
  for (const box of page.all('.stage input')) page.tick(box, true);
  assert.match(page.text('.tally'), /^All steps done/);
  assert.deepEqual(page.errors, []);
});

const answerQuiz = (page, rights) => {
  const { QUIZZES: all } = page;
  page.all('.quiz fieldset').forEach((f, n) => {
    const question = f.querySelector('legend').textContent.replace(/^\d\. /, ''), plain = (t) => t.replaceAll('`', '');
    const q = all.find((x) => plain(x.q) === question);
    const label = [...f.querySelectorAll('.option')].find((l) => (l.textContent === plain(q.right)) === (n < rights));
    page.tick(label.querySelector('input'), true);
  });
  page.button('Check my answers').click();
};

test('a quiz: open questions, a failed and a passed try', () => {
  const page = Object.assign(openPage({ hash: '#/lesson/erc' }), { QUIZZES: QUIZZES.erc });
  page.button('Check my answers').click();
  assert.match(page.text('.quiz .says'), /^5 questions are still open/);
  answerQuiz(page, 3);
  assert.match(page.text('.quiz .says'), /^3 of 5 right\. Read/);
  assert.equal(page.all('.option.wrong').length, 2);
  assert.equal(page.all('.option.right').length, 5);
  assert.match(page.text('#track li.begun'), /ERC, started/);
  page.button('Try again').click();
  answerQuiz(page, 4);
  assert.match(page.text('.quiz .says'), /Lesson complete/);
  assert.match(page.text('#track li.done'), /ERC, done/);
  assert.deepEqual(page.progress().quiz.erc, { best: 4, last: 4, of: 5, tries: 2 });
});

const cardOf = (page) => SHORTCUTS.find((s) => (s.editor === 'sch' || s.editor === 'all') && (s.ctx ? `${s.action} (${s.ctx})` : s.action) === page.text('.ask'));
const NAMES = { Del: 'Delete' };
const hit = (page, combo) => { const keys = combo.split(/(?<=.)\+(?=.)/), last = keys.at(-1); return page.key(page.one('.keypad'), NAMES[last] ?? last, { ctrlKey: keys.slice(0, -1).includes('Ctrl'), altKey: keys.slice(0, -1).includes('Alt'), shiftKey: keys.slice(0, -1).includes('Shift') }); };

test('a round by pressing keys: a miss comes back', () => {
  const page = openPage({ hash: '#/shortcuts' });
  page.button('Start a round').click();
  const missed = cardOf(page);
  assert.equal(hit(page, missed.key === 'Q' ? 'W' : 'Q').defaultPrevented, true);
  assert.match(page.text('.trainer .says'), /^You pressed/);
  page.button('Next').click();
  let cards = 1;
  while (page.one('.keypad')) {
    const card = cardOf(page);
    cards += 1;
    page.key(page.one('.keypad'), 'Control', { ctrlKey: true }); // a held modifier is not an answer
    hit(page, card.key);
    assert.match(page.text('.trainer .says'), /^Right/, card.id);
    (page.button('Next') ?? page.button('See the result')).click();
  }
  assert.equal(cards, 13);
  assert.match(page.text('.trainer .says'), /^11 of 12 right/);
  assert.equal(page.progress().keys[missed.id].box, 0);
  assert.equal(Object.values(page.progress().keys).filter((k) => k.box === 1).length, 11);
  assert.deepEqual(page.errors, []);
});

test('on a phone the trainer offers four answers', () => {
  const page = openPage({ hash: '#/shortcuts', coarse: true });
  page.button('Start a round').click();
  let n = 0;
  while (page.one('.four')) { page.one('.four button').click(); (page.button('Next') ?? page.button('See the result')).click(); assert.ok(++n < 400); }
  assert.match(page.text('.trainer .says'), /of 12 right/);
});

test('Tab leaves the key field, Esc shows the answer', () => {
  const page = openPage({ hash: '#/shortcuts' });
  page.button('Start a round').click();
  assert.equal(page.key(page.one('.keypad'), 'Tab').defaultPrevented, false);
  page.key(page.one('.keypad'), 'Escape');
  assert.match(page.text('.trainer .says'), /^It is/);
});

test('the list of shortcuts can be searched', () => {
  const page = openPage({ hash: '#/shortcuts' });
  const search = page.one('#key-search');
  search.value = 'route a single'; search.dispatchEvent(new page.window.Event('input'));
  assert.equal(page.all('.keylist li').length, 1);
  search.value = '<b>zzz'; search.dispatchEvent(new page.window.Event('input'));
  assert.match(page.text('#main'), /No shortcut fits/);
});

test('settings: look and keyboard', () => {
  const page = openPage({ hash: '#/settings' });
  const radio = (words) => page.all('.tick').find((l) => l.textContent.includes(words)).querySelector('input');
  page.tick(radio('dark'), true);
  assert.equal(page.document.documentElement.getAttribute('data-theme'), 'dark');
  page.tick(radio('Mac'), true);
  page.go('#/lesson/drc');
  assert.match(page.text('.steps'), /CmdZ/);
  const again = openPage({ hash: '#/', saved: { 'kicad-companion-1': page.progress() } });
  assert.equal(again.document.documentElement.getAttribute('data-theme'), 'dark');
});

test('progress goes to a file and comes back', async () => {
  const page = openPage({ hash: '#/lesson/erc' });
  page.tick(page.one('.steps input'), true);
  page.go('#/settings');
  page.button('Save to a file').click();
  const [{ name, blob }] = page.downloads;
  assert.equal(name, 'kicad-companion-progress.json');
  const text = await new Promise((done) => { const r = new page.window.FileReader(); r.onload = () => done(r.result); r.readAsText(blob); });

  const other = openPage({ hash: '#/settings' });
  const give = async (content) => {
    const input = other.one('input[type=file]');
    Object.defineProperty(input, 'files', { configurable: true, value: [{ name: 'x.json', size: content.length, text: async () => content }] });
    input.dispatchEvent(new other.window.Event('change'));
    await new Promise((r) => setTimeout(r, 10));
  };
  for (const bad of ['', '[]', 'null', '{"version":2}', '{"version":1,"name":"another app"}', 'hello']) { await give(bad); assert.match(other.text('#main .says'), /Nothing was changed/); }
  await give(text);
  assert.equal(other.progress === undefined || other.kept.has('kicad-companion-1'), false); // not before the yes
  other.button('Replace my progress').click();
  assert.match(other.text('#main .says'), /^Opened x\.json/);
  assert.equal(other.progress().steps['erc/0'], true);
  other.button('Delete progress').click();
  other.button('Delete everything').click();
  assert.deepEqual(other.progress().steps, {});
});

test('the glossary points to real lessons and can be searched', () => {
  const page = openPage({ hash: '#/guide' });
  assert.ok(page.all('.glossary dt').length > 30);
  const search = page.one('#word-search');
  search.value = 'ratsnest'; search.dispatchEvent(new page.window.Event('input'));
  assert.equal(page.all('.glossary dt').length, 1);
  search.value = 'qqq'; search.dispatchEvent(new page.window.Event('input'));
  assert.match(page.text('.glossary'), /Nothing found/);
});

test('every page opens without errors, loads nothing and has one heading', () => {
  const page = openPage();
  for (const hash of ['#/', '#/first-board', '#/shortcuts', '#/guide', '#/settings', ...LESSONS.map((l) => `#/lesson/${l.id}`), '#/lesson/none', '#/constructor', '#/toString']) {
    page.go(hash);
    assert.equal(page.all('#main h1').length, 1, hash);
    assert.doesNotMatch(page.text('#main'), /undefined|\[object|NaN|\*\*|\[\[/, hash);
    for (const a of page.all('#main a[href^="#/lesson/"]')) assert.ok(LESSONS.some((l) => a.getAttribute('href') === `#/lesson/${l.id}`), a.getAttribute('href'));
  }
  assert.deepEqual([page.errors, page.loads], [[], []]);
});

test('two tabs do not undo each other', () => {
  const page = openPage({ hash: '#/lesson/erc' });
  page.tick(page.one('.steps input'), true);
  const other = page.progress(); other.steps['drc/0'] = true; // saved by a second tab
  page.kept.set('kicad-companion-1', JSON.stringify(other));
  page.window.dispatchEvent(new page.window.Event('focus'));
  page.tick(page.all('.steps input')[1], true);
  assert.deepEqual(Object.keys(page.progress().steps).sort(), ['drc/0', 'erc/0', 'erc/1']);
});

test('the 3D deck has no levels, and the calculator suggests no hair-thin track', () => {
  const page = openPage({ hash: '#/shortcuts' });
  const level = () => page.all('fieldset').find((f) => f.textContent.startsWith('How much'));
  assert.equal(level().disabled, false);
  page.tick(page.all('.tick').find((l) => l.textContent === '3D Viewer').querySelector('input'), true);
  assert.equal(level().disabled, true);
  page.go('#/lesson/boardsetup');
  const amps = page.all('.lab input[type=range]').find((i) => i.max === '5');
  amps.value = '0.1'; amps.dispatchEvent(new page.window.Event('input', { bubbles: true }));
  assert.match(page.text('#main'), /less than 0\.15 mm/);
});
