import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOEL_IDS, generate, fromKey, validate, tijdWoord } from '../js/rekenen-g5.js';

for (const doel of DOEL_IDS) {
  test(`${doel}: 5000 opgaven kloppen allemaal`, () => {
    const gezien = new Set();
    for (let s = 1; s <= 5000; s++) {
      const item = generate(doel, s);
      const fouten = validate(item);
      assert.deepEqual(fouten, [], `${item.key}: ${fouten.join(', ')}`);
      gezien.add(item.expr);
    }
    assert.ok(gezien.size >= 20, `te weinig verschillende opgaven (${gezien.size})`);
  });
}

test('klokkijken in het Nederlands', () => {
  assert.equal(tijdWoord(3, 30), 'half 4');
  assert.equal(tijdWoord(12, 30), 'half 1');
  assert.equal(tijdWoord(3, 15), 'kwart over 3');
  assert.equal(tijdWoord(3, 45), 'kwart voor 4');
  assert.equal(tijdWoord(12, 45), 'kwart voor 1');
  assert.equal(tijdWoord(7, 0), '7 uur');
});

test('een opgave komt via de sleutel precies zo terug', () => {
  for (const doel of DOEL_IDS) { const a = generate(doel, 77); assert.deepEqual(fromKey(a.key), a); }
});
