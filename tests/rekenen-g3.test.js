// De computer kijkt alle opgaven na (fase 5, laag 1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOEL_IDS, generate, fromKey, validate, solve } from '../js/rekenen-g3.js';

const PER_DOEL = 5000;

for (const doel of DOEL_IDS) {
  test(`${doel}: ${PER_DOEL} opgaven kloppen allemaal`, () => {
    const gezien = new Set();
    for (let s = 1; s <= PER_DOEL; s++) {
      const item = generate(doel, s);
      const fouten = validate(item);
      assert.deepEqual(fouten, [], `${item.key}: ${fouten.join(', ')}`);
      gezien.add(item.expr);
    }
    assert.ok(gezien.size >= 9, `te weinig verschillende opgaven (${gezien.size})`);
  });
}

test('een opgave komt via de sleutel precies zo terug', () => {
  for (const doel of DOEL_IDS) {
    const a = generate(doel, 42);
    const b = fromKey(a.key);
    assert.deepEqual(b, a);
  }
});

test('voorbeelden', () => {
  assert.equal(solve('8+5'), 13);
  assert.equal(solve('13-5'), 8);
  assert.equal(solve('7=3+?'), 4);
  assert.equal(solve('na 39'), 40);
  assert.equal(solve('voor 40'), 39);
  assert.equal(solve('tel 6'), 6);
});

test('geen herhaling binnen een rondje als dat te vermijden is', () => {
  const a = generate('r3-plus10', 7);
  const b = generate('r3-plus10', 7, [a.key]);
  assert.notEqual(a.key, b.key);
});
