import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { trapFocus } from '../src/focus.js';

// A stand-in for a dialog with three controls and one that is hidden.
function layer() {
  const doc = { activeElement: null };
  const control = (shown = true) => {
    const el = { getClientRects: () => (shown ? [1] : []), focus: () => (doc.activeElement = el) };
    return el;
  };
  const controls = [control(), control(), control(), control(false)];
  let press;
  trapFocus({
    ownerDocument: doc,
    querySelectorAll: () => controls,
    addEventListener: (_, handler) => (press = handler),
  });
  const tab = (shiftKey = false) => {
    let stopped = false;
    press({ key: 'Tab', shiftKey, preventDefault: () => (stopped = true) });
    return stopped;
  };
  return { doc, controls, tab };
}

test('Tab goes from the last control to the first, and back', () => {
  const { doc, controls, tab } = layer();
  doc.activeElement = controls[2];
  assert.equal(tab(), true);
  assert.equal(doc.activeElement, controls[0]);
  assert.equal(tab(true), true);
  assert.equal(doc.activeElement, controls[2]);
});

test('Tab between controls is left to the browser', () => {
  const { doc, controls, tab } = layer();
  doc.activeElement = controls[1];
  assert.equal(tab(), false);
  assert.equal(tab(true), false);
});

test('the menu and the booking both use the trap', () => {
  const read = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');
  assert.match(read('site.js'), /trapFocus\(menu\)/);
  assert.match(read('booking.js'), /trapFocus\(dialog\)/);
});
