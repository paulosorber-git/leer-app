import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOEL_IDS, generate, fromKey, validate, build } from '../js/spelling-g5.js';

for (const doel of DOEL_IDS) {
  test(`${doel}: elke zin klopt`, () => {
    for (let i = 0; i < 12; i++) {
      const item = build(doel, `${doel.slice(3)}:${i}`);
      assert.deepEqual(validate(item), [], `${item.key}: ${item.options}`);
    }
    for (let s = 1; s <= 500; s++) assert.deepEqual(validate(generate(doel, s)), []);
  });
}
test('een opgave komt via de sleutel precies zo terug', () => {
  for (const doel of DOEL_IDS) { const a = generate(doel, 3); assert.deepEqual(fromKey(a.key), a); }
});
