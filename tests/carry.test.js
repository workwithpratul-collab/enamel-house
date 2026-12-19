import test from 'node:test';
import assert from 'node:assert/strict';
import { readCarried, withCarried } from '../src/carry.js';

const page = 'https://example.org/site/root-canal.html';

test('a tooth and a treatment stage survive the trip to the next page', () => {
  const href = withCarried(page, { tooth: 't46', stage: { mode: 'root', p: 0.4 } });
  assert.deepEqual(readCarried(new URL(href).search), { tooth: 't46', stage: { mode: 'root', p: 0.4 } });
  assert.equal(withCarried(href, { tooth: null, stage: null }), page);
  assert.equal(new URL(withCarried(`${page}#prices`, { tooth: 't46' })).hash, '#prices');
});

test('nonsense in the address is ignored', () => {
  for (const search of ['', '?tooth=t99&at=root:9', '?tooth=not-sure&at=toString:0.5', '?at=root', '?at=root:x']) {
    assert.deepEqual(readCarried(search), { tooth: null, stage: null }, search);
  }
});
