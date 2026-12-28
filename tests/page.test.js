import test from 'node:test';
import assert from 'node:assert/strict';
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
