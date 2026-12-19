import test from 'node:test';
import assert from 'node:assert/strict';
import { config } from '../src/config.js';
import { scenes, stageAt, treatments } from '../src/treatments.js';
import { groups, upperRow, lowerRow, toothName, NOT_SURE } from '../src/teeth.js';
import {
  openingRows, priceRange, freeDays, readIndianMobile, readName, furthestStep, stepsFor, answerRows, NO_PAIN, buildMessage, whatsappLink, contactLinks, slotLabel,
} from '../src/booking-logic.js';

const HOUR = 3600000;
const answers = {
  tooth: 't36', feel: 'Sharp', since: 'Weeks', flags: 'No',
  slot: Date.parse('2030-01-02T11:30:00+05:30'), name: ' Asha  Rao ', phone: '098765 43210',
};
const before = Date.parse('2030-01-01T00:00:00+05:30');

test('28 teeth with the right names', () => {
  const ids = groups.flatMap((g) => g.teeth.map((t) => t.id));
  assert.equal(new Set(ids).size, 28);
  assert.deepEqual([...upperRow, ...lowerRow].sort(), ids.sort());
  assert.equal(toothName('t36'), 'Lower left first molar');
  assert.equal(toothName('t11'), 'Upper right central incisor');
});

test('slots are always in the future, in opening hours and never on a closed day', () => {
  const start = Date.parse('2026-12-28T00:00:00Z');
  for (let h = 0; h < 24 * 21; h++) {
    const now = start + h * HOUR;
    const days = freeDays(config, now);
    assert.equal(days.length, config.sampleSlots.daysToShow);
    for (const slot of days.flatMap((d) => d.slots)) {
      assert.ok(slot >= now + HOUR);
      const ist = new Date(slot + 5.5 * HOUR);
      const hours = config.openingTimes[ist.getUTCDay()];
      assert.ok(hours, 'clinic is open that day');
      const hhmm = ist.toISOString().slice(11, 16);
      assert.ok(hhmm >= hours.open && hhmm < hours.close);
    }
  }
});

test('a slot reads as the Indian time it stands for', () => {
  assert.equal(slotLabel(answers.slot), 'Wednesday 2 January, 11:30 am');
});

test('opening times read in plain words', () => {
  assert.deepEqual(openingRows(config.openingTimes), [
    ['Monday to Friday', '10 am to 8 pm'],
    ['Saturday', '10 am to 5 pm'],
    ['Sunday', 'Closed'],
  ]);
  assert.equal(openingRows([null, { open: '09:30', close: '12:00' }])[0][1], '9:30 am to 12 pm');
});

test('every treatment has a price, in Indian digits', () => {
  for (const t of treatments) assert.ok(config.prices[t.id], t.id);
  assert.equal(priceRange({ from: 38000, to: 120000 }), '₹38,000 to ₹1,20,000');
});

test('the slider always has a stage, and every stage can be reached', () => {
  for (const mode of Object.keys(scenes)) {
    const seen = new Set();
    for (let p = 0; p <= 1000; p++) seen.add(stageAt(mode, p / 1000).name);
    assert.deepEqual([...seen], scenes[mode].stages.map((s) => s.name));
  }
});

test('Indian mobile numbers', () => {
  for (const ok of ['9876543210', '98765 43210', '+91 98765-43210', '09876543210', '919876543210', '00919876543210']) {
    assert.equal(readIndianMobile(ok).value, '+91 98765 43210', ok);
  }
  for (const bad of ['', '12345', '5876543210', '98765432101', '+1 415 555 0100', '98765abcde']) {
    assert.ok(readIndianMobile(bad).error, bad);
  }
});

test('names in any script, but not blanks or digits', () => {
  assert.equal(readName(' आशा  राव ').value, 'आशा राव');
  assert.ok(readName('   ').error);
  assert.ok(readName('123').error);
});

test('only a clear No passes the safety question', () => {
  assert.equal(furthestStep(answers, before), 5);
  assert.equal(furthestStep({ ...answers, flags: 'Yes' }, before), 3);
  assert.equal(furthestStep({ ...answers, flags: 'Not sure' }, before), 3);
  assert.equal(furthestStep(answers, answers.slot + 1), 3, 'a slot that has passed');
});

test('a treatment takes the place of the tooth', () => {
  const booking = { ...answers, tooth: null, treatment: 'Implant' };
  const message = buildMessage('Enamel House', booking);
  assert.match(message, /Treatment: Implant\n/);
  assert.doesNotMatch(message, /Tooth:/);
  assert.equal(answerRows(booking)[0].join(), 'Treatment,Implant');
});

test('no pain skips the question about how long', () => {
  const booking = { ...answers, tooth: null, treatment: 'Teeth alignment', feel: NO_PAIN, since: '' };
  assert.ok(!stepsFor(booking).includes('since'));
  assert.equal(furthestStep(booking, before), 4);
  assert.equal(furthestStep({ ...booking, flags: '' }, before), 1);
  assert.equal(furthestStep({ ...booking, flags: 'Yes' }, before), 2, 'safety still stops it');
  assert.doesNotMatch(buildMessage('Enamel House', booking), /Since:/);
  assert.match(buildMessage('Enamel House', booking), /Feels: No pain\n/);
});

test('message and link', () => {
  const message = buildMessage('Enamel House', answers);
  assert.match(message, /Tooth: Lower left first molar\n/);
  assert.match(message, /Name: Asha Rao\n/);
  assert.match(buildMessage('Enamel House', { ...answers, tooth: NOT_SURE }), /Tooth: Not sure\n/);
  assert.equal(whatsappLink('', message), '');
  assert.equal(whatsappLink('12345', message), '');
  const url = new URL(whatsappLink('+91 98765 43210', message));
  assert.equal(url.origin + url.pathname, 'https://wa.me/919876543210');
  assert.equal(url.searchParams.get('text'), message);
});

test('contact buttons without a number are left out', () => {
  const clinicName = 'Enamel House';
  const kinds = (c) => contactLinks({ clinicName, ...c }).map((l) => l.kind);
  assert.deepEqual(kinds({ phoneNumber: '', whatsappNumber: '' }), []);
  assert.deepEqual(kinds({}), []);
  assert.deepEqual(kinds({ phoneNumber: '12', whatsappNumber: '98765 43210' }), ['whatsapp']);
  assert.deepEqual(kinds({ phoneNumber: '9876543210', whatsappNumber: '9876543210' }), ['phone', 'whatsapp']);
  for (const { href } of contactLinks({ clinicName, phoneNumber: '9876543210', whatsappNumber: '9876543210' })) {
    assert.match(href, /^(tel:\+919876543210$|https:\/\/wa\.me\/919876543210\?text=)/);
  }
});
