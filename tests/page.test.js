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
