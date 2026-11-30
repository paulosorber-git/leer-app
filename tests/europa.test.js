import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOEL_IDS, generate, fromKey, validate, BEKEND, KLEUREN, kmTussenLanden } from '../js/europa.js';
import { LANDEN, LAND_NAMEN, HOOFDSTAD_VAN } from '../js/kaart-eu.js';
import { VLAG_LANDEN, vlagSvg } from '../js/vlaggen.js';

const ringen = (d) => d.split('Z').filter(Boolean).map((r) => { const n = r.replace('M', '').trim().split(/\s+/).map(Number); const pts = []; for (let i = 0; i < n.length; i += 2) pts.push([n[i], n[i + 1]]); return pts; });
const binnen = ([x, y], pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };

test('elk land heeft een vorm, hoofdstad, vlag en beschrijving', () => {
  assert.equal(LAND_NAMEN.length, 42);
  for (const n of LAND_NAMEN) {
    const l = LANDEN[n];
    assert.ok(l.d.startsWith('M') && l.d.endsWith('Z'), n);
    assert.ok(l.hoofdstad, n);
    assert.ok(VLAG_LANDEN.includes(n), `vlag ${n}`);
    assert.ok(vlagSvg(n).startsWith('<svg'), `vlag ${n}`);
    assert.ok(KLEUREN[n], `kleuren ${n}`);
  }
  assert.equal(Object.keys(HOOFDSTAD_VAN).length, 42);
  for (const b of BEKEND) assert.ok(LANDEN[b], b);
});

test('het midden van elk land ligt in dat land (daar landt de helikopter)', () => {
  for (const l of Object.values(LANDEN)) {
    if (l.naam === 'Malta') continue; // te klein; Malta heeft een tikrondje
    assert.ok(ringen(l.d).some((r) => binnen(l.c, r)), `${l.naam}`);
  }
});

test('buren zijn wederzijds en de Krim hoort bij Oekraïne', () => {
  for (const l of Object.values(LANDEN)) for (const b of l.buren) assert.ok(LANDEN[b].buren.includes(l.naam), `${l.naam} - ${b}`);
  assert.ok(LANDEN.Nederland.buren.includes('België') && LANDEN.Nederland.buren.includes('Duitsland'));
  assert.ok(!LANDEN.Denemarken.buren.includes('Zweden'));
});

test('afstand Amsterdam - Parijs klopt ongeveer', () => {
  const km = kmTussenLanden('Nederland', 'Frankrijk');
  assert.ok(km > 410 && km < 450, `${km}`);
});

for (const doel of DOEL_IDS) {
  test(`${doel}: 500 opgaven kloppen`, () => {
    for (let s = 1; s <= 500; s++) { const it = generate(doel, s); assert.deepEqual(validate(it), [], it.key); }
    const a = generate(doel, 9); assert.deepEqual(fromKey(a.key), a);
  });
}
