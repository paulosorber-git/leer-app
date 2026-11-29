// De computer kijkt alle leesopgaven na.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOEL_IDS, generate, fromKey, validate, WOORDEN, ZINNEN } from '../js/lezen-g3.js';
import { HEEFT_PLAATJE } from '../js/plaatjes.js';

for (const doel of DOEL_IDS) {
  test(`${doel}: 3000 opgaven kloppen allemaal`, () => {
    const gezien = new Set();
    for (let s = 1; s <= 3000; s++) {
      const item = generate(doel, s);
      const fouten = validate(item);
      assert.deepEqual(fouten, [], `${item.key}: ${fouten.join(', ')}`);
      if (item.beeld) assert.ok(HEEFT_PLAATJE(item.beeld), `geen plaatje voor ${item.beeld}`);
      gezien.add(item.expr);
    }
    assert.ok(gezien.size >= 6, `te weinig verschillende opgaven (${gezien.size})`);
  });
}

test('elk woord met plaatje heeft ook echt een plaatje', () => {
  for (const w of Object.keys(WOORDEN)) assert.ok(HEEFT_PLAATJE(w), w);
  for (const [, w] of ZINNEN) assert.ok(HEEFT_PLAATJE(w), w);
});

test('afleiders zijn andere woorden dan het antwoord', () => {
  for (const [w, d] of Object.entries(WOORDEN)) for (const x of d.lijkt) assert.notEqual(x, w);
});

test('een opgave komt via de sleutel precies zo terug', () => {
  for (const doel of DOEL_IDS) {
    const a = generate(doel, 99);
    assert.deepEqual(fromKey(a.key), a);
  }
});

test('ei/ij en au/ou nooit samen als keuze', () => {
  for (let s = 1; s < 2000; s++) {
    const it = generate('l3-klank', s);
    const o = it.options;
    assert.ok(!(o.includes('ei') && o.includes('ij')), it.key);
    assert.ok(!(o.includes('au') && o.includes('ou')), it.key);
  }
});
