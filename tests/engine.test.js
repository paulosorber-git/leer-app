import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { DOEL_IDS } from '../js/rekenen-g3.js';

const T0 = new Date(2026, 10, 30, 15, 0).getTime();
const DAG = 86400000;

const play = (p, round, uitkomst, now = T0) => {
  E.startItem(p, round, now);
  return E.record(p, round, uitkomst, now);
};

test('3 keer meteen goed op rij: een stap moeilijker', () => {
  const p = E.newProfile(T0, { naam: 'Sam' });
  const r = E.newRound(p, T0, 1);
  play(p, r, 'goed'); r.i++;
  play(p, r, 'goed'); r.i++;
  const ev = play(p, r, 'goed');
  assert.equal(ev.omhoog, true);
  assert.equal(p.rekenen.pos, 1);
});

test('2 keer helemaal fout op rij: een stap terug, nooit onder 0', () => {
  const p = E.newProfile(T0, { naam: 'Sam', startpunt: 'midden' });
  const r = E.newRound(p, T0, 1);
  play(p, r, 'fout'); r.i++;
  play(p, r, 'fout');
  assert.equal(p.rekenen.pos, 1);
  const p0 = E.newProfile(T0, { naam: 'Sam' });
  const r0 = E.newRound(p0, T0, 1);
  play(p0, r0, 'fout'); r0.i++;
  play(p0, r0, 'fout');
  assert.equal(p0.rekenen.pos, 0);
});

test('tweede kans telt niet als fout voor de niveauregel', () => {
  const p = E.newProfile(T0, { naam: 'Sam', startpunt: 'midden' });
  const r = E.newRound(p, T0, 1);
  play(p, r, 'tweede'); r.i++;
  play(p, r, 'tweede');
  assert.equal(p.rekenen.pos, 2);
});

test('fout gemaakte opgave komt na 1, 3 en 7 dagen terug en verdwijnt daarna', () => {
  const p = E.newProfile(T0, { naam: 'Sam' });
  const r = E.newRound(p, T0, 1);
  E.startItem(p, r, T0);
  const key = r.item.key;
  E.record(p, r, 'fout', T0);
  assert.equal(p.review.length, 1);
  assert.equal(p.review[0].due, T0 + DAG);
  let now = T0 + DAG;
  for (const verwacht of [3, 7]) {
    const rr = E.newRound(p, now, 2);
    const it = E.startItem(p, rr, now);
    assert.equal(it.key, key);
    assert.equal(it.isReview, true);
    E.record(p, rr, 'goed', now);
    assert.equal(p.review[0].due, now + verwacht * DAG);
    now += verwacht * DAG;
  }
  const rr = E.newRound(p, now, 3);
  E.startItem(p, rr, now);
  E.record(p, rr, 'goed', now);
  assert.equal(p.review.length, 0);
});

test('beheerst na 8 van de laatste 10 meteen goed', () => {
  const stat = { recent: [1, 1, 1, 1, 1, 1, 1, 0, 0.5], tries: 9, beheerstOp: null };
  assert.equal(E.isBeheerst(stat), false);
  stat.recent.push(1);
  assert.equal(E.isBeheerst(stat), true);
});

test('stickers: eerste rondje geeft goud, nooit twee tegelijk', () => {
  const p = E.newProfile(T0, { naam: 'Sam' });
  const r = E.newRound(p, T0, 1);
  for (let i = 0; i < E.RONDE; i++) { play(p, r, 'goed'); r.i++; }
  assert.equal(E.finishRound(p, r, T0 + 4 * 60000), 'gold');
  assert.equal(E.finishRound(p, r, T0 + 8 * 60000), null);
});

test('oefentijd telt op en de limiet werkt', () => {
  const p = E.newProfile(T0, { naam: 'Sam' });
  p.settings.limit = 10;
  for (let k = 0; k < 3; k++) {
    const r = E.newRound(p, T0 + k * 4 * 60000, k);
    E.finishRound(p, r, T0 + (k + 1) * 4 * 60000);
  }
  assert.equal(E.minutesToday(p, T0 + 12 * 60000), 12);
  assert.equal(E.limitReached(p, T0 + 12 * 60000), true);
});

test('een rondje heeft geen dubbele opgaven en herhaalt het vorige leerdoel op plek 4', () => {
  const p = E.newProfile(T0, { naam: 'Sam', startpunt: 'eind' });
  const r = E.newRound(p, T0, 9);
  const keys = [];
  for (let i = 0; i < E.RONDE; i++) { r.i = i; keys.push(E.startItem(p, r, T0).key); }
  assert.equal(new Set(keys).size, E.RONDE);
  assert.ok(keys[3].startsWith(DOEL_IDS[5] + '|'));
});

test('bijnaam wordt ingekort en nooit leeg', () => {
  assert.equal(E.newProfile(T0, { naam: '   ' }).kind.naam, 'Sam');
  assert.equal(E.newProfile(T0, { naam: 'x'.repeat(50) }).kind.naam.length, 20);
});
