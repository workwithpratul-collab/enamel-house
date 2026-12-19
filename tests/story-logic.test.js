import test from 'node:test';
import assert from 'node:assert/strict';
import {
  scenes, createStory, keyStep, unfinished, sumOf, patientMessage, toothNumber,
  chairs, freeGaps, findChair, day,
} from '../src/story-logic.js';

test('Next plays each tap, then moves on, and stops at scene 6', () => {
  const story = createStory();
  assert.equal(story.back(), false); // nothing before scene 1
  const seen = [[story.scene, story.step]];
  while (story.next()) seen.push([story.scene, story.step]);
  const expected = scenes.flatMap((s, i) => [...Array(s.taps.length + 1).keys()].map((k) => [i, k]));
  assert.equal(scenes.length, 6);
  assert.deepEqual(seen, expected);
  assert.equal(story.scene, 5);
  assert.equal(story.isLast, true);
  assert.equal(story.next(), false);
  assert.equal(story.scene, 5);
});

test('Back retraces every step to scene 1', () => {
  const story = createStory();
  const there = [];
  do there.push([story.scene, story.step]); while (story.next());
  const back = [];
  do back.push([story.scene, story.step]); while (story.back());
  assert.deepEqual(back, there.reverse());
  assert.equal(story.isFirst, true);
});

test('arrow keys move the story; other keys and browser shortcuts do not', () => {
  assert.equal(keyStep({ key: 'ArrowRight' }), 1);
  assert.equal(keyStep({ key: 'ArrowLeft' }), -1);
  assert.equal(keyStep({ key: 'ArrowDown' }), 0);
  assert.equal(keyStep({ key: 'ArrowLeft', altKey: true }), 0);
});

test('the total is the sum of the six listed amounts', () => {
  assert.equal(unfinished.length, 6);
  let total = 0;
  for (const p of unfinished) total += p.amount;
  assert.equal(sumOf(unfinished), total);
  assert.equal(total, 53600);
});

test('every prepared message has the patient’s name and tooth', () => {
  for (const p of unfinished) {
    const message = patientMessage(p);
    assert.ok(message.includes(p.name.split(' ')[0]), p.name);
    assert.ok(message.includes(`tooth ${toothNumber(p.tooth)}`), p.name);
    assert.doesNotMatch(message, /undefined|null/);
  }
});

test('the chair offered is really free', () => {
  for (const p of unfinished) {
    const { chair, from, to } = findChair(p.hours);
    assert.ok(from >= 13 && to <= day.close);
    assert.ok(freeGaps(chairs[chair - 1]).some(([a, b]) => a <= from && to <= b), p.name);
  }
});
