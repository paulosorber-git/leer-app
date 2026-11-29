import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOEL_IDS, generate, fromKey, validate } from '../js/topo-g5.js';
import { PROVINCIES, STEDEN, HOOFDSTEDEN, kmTussen, kmTussenPunten } from '../js/kaart-nl.js';

const ringen = (d) => d.split('Z').filter(Boolean).map((r) => { const n = r.replace('M', '').trim().split(/\s+/).map(Number); const pts = []; for (let i = 0; i < n.length; i += 2) pts.push([n[i], n[i + 1]]); return pts; });
const binnen = ([x, y], pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
const inProvincie = (xy, prov) => ringen(PROVINCIES[prov].d).some((r) => binnen(xy, r));

test('elke stad ligt op de kaart in haar eigen provincie', () => {
  for (const s of Object.values(STEDEN)) assert.ok(inProvincie(s.xy, s.prov), `${s.naam} ligt niet in ${s.prov}`);
});

test('12 provincies en 12 hoofdsteden', () => {
  assert.equal(Object.keys(PROVINCIES).length, 12);
  assert.equal(HOOFDSTEDEN.length, 12);
  assert.equal(new Set(HOOFDSTEDEN.map((h) => STEDEN[h].prov)).size, 12);
});

test('afstanden kloppen ongeveer met de werkelijkheid', () => {
  const km = kmTussen(STEDEN.Amsterdam, STEDEN.Rotterdam);
  assert.ok(km > 50 && km < 65, `Amsterdam-Rotterdam ${km} km`);
  const kaart = kmTussenPunten(STEDEN.Groningen.xy, STEDEN.Maastricht.xy);
  const echt = kmTussen(STEDEN.Groningen, STEDEN.Maastricht);
  assert.ok(Math.abs(kaart - echt) < 15, `kaart ${kaart} km, echt ${echt} km`);
});

for (const doel of DOEL_IDS) {
  test(`${doel}: 500 opgaven kloppen`, () => {
    for (let s = 1; s <= 500; s++) { const it = generate(doel, s); assert.deepEqual(validate(it), [], it.key); }
    const a = generate(doel, 5); assert.deepEqual(fromKey(a.key), a);
  });
}
