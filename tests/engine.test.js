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
  assert.equal(p.vakken.r3.pos, 1);
});

test('2 keer helemaal fout op rij: een stap terug, nooit onder 0', () => {
  const p = E.newProfile(T0, { naam: 'Sam', startpunt: 'midden' });
  const r = E.newRound(p, T0, 1);
  play(p, r, 'fout'); r.i++;
  play(p, r, 'fout');
  assert.equal(p.vakken.r3.pos, 1);
  const p0 = E.newProfile(T0, { naam: 'Sam' });
  const r0 = E.newRound(p0, T0, 1);
  play(p0, r0, 'fout'); r0.i++;
  play(p0, r0, 'fout');
  assert.equal(p0.vakken.r3.pos, 0);
});

test('tweede kans telt niet als fout voor de niveauregel', () => {
  const p = E.newProfile(T0, { naam: 'Sam', startpunt: 'midden' });
  const r = E.newRound(p, T0, 1);
  play(p, r, 'tweede'); r.i++;
  play(p, r, 'tweede');
  assert.equal(p.vakken.r3.pos, 2);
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

test('oud profiel (v0.1, alleen rekenen) wordt netjes overgezet', () => {
  const oud = { v: 1, kind: { naam: 'Noor' }, settings: { limit: 20 }, rekenen: { pos: 4 }, doelen: { 'r3-tel10': { recent: [1], tries: 1, beheerstOp: null } }, review: [], stars: 9, rounds: 2, days: [], time: {}, stickers: ['gold'] };
  const p = E.migrate(oud);
  assert.equal(p.vakken.r3.pos, 4);
  assert.equal(p.vakken.l3.pos, 0);
  assert.equal(p.rekenen, undefined);
  assert.deepEqual(p.doelen['r3-tel10'].recent, [1]);
  assert.ok(p.doelen['l3-hak']);
  assert.equal(p.stars, 9);
});

test('lezen: rondje gebruikt leesopgaven en eigen niveau', () => {
  const p = E.newProfile(T0, { naam: 'Sam' });
  const r = E.newRound(p, T0, 5, 'l3');
  for (let i = 0; i < 3; i++) { r.i = i; E.startItem(p, r, T0); assert.ok(r.item.doel.startsWith('l3-')); E.record(p, r, 'goed', T0); }
  assert.equal(p.vakken.l3.pos, 1);
  assert.equal(p.vakken.r3.pos, 0);
});

test('herhalingen blijven bij hun eigen vak', () => {
  const p = E.newProfile(T0, { naam: 'Sam' });
  const r = E.newRound(p, T0, 1, 'r3');
  E.startItem(p, r, T0);
  E.record(p, r, 'fout', T0);
  const l = E.newRound(p, T0 + 2 * DAG, 2, 'l3');
  E.startItem(p, l, T0 + 2 * DAG);
  assert.ok(l.item.doel.startsWith('l3-'));
  assert.equal(l.item.isReview, undefined);
});

test('profiel uit v0.2 (rekenen en lezen) wordt overgezet naar groep 3', () => {
  const p = E.migrate({ v: 2, kind: { naam: 'Noor', groep: 3 }, settings: {}, vakken: { rekenen: { pos: 5 }, lezen: { pos: 2 } }, doelen: {}, review: [], stars: 1, rounds: 1, days: [], time: {}, stickers: [] });
  assert.equal(p.vakken.r3.pos, 5);
  assert.equal(p.vakken.l3.pos, 2);
  assert.equal(p.vakken.rekenen, undefined);
  assert.equal(p.vakken.r5.pos, 0);
});

test('groep 5: startpunt geldt voor alle vakken van groep 5', () => {
  const p = E.newProfile(T0, { naam: 'Noor', groep: 5, startpunt: 'midden' });
  assert.deepEqual(E.vakkenVoor(5), ['r5', 's5', 't5', 'e5']);
  assert.deepEqual(E.hoofdvakkenVoor(5), ['r5', 's5', 't5']);
  assert.equal(p.vakken.e5.pos, 0);
  assert.equal(p.vakken.r5.pos, 2);
  assert.equal(p.vakken.t5.pos, 1);
  assert.equal(p.vakken.r3.pos, 0);
});

test('topografie: rondje met kaartopgaven, goed antwoord is een plek', () => {
  const p = E.newProfile(T0, { naam: 'Noor', groep: 5 });
  const r = E.newRound(p, T0, 4, 't5');
  const it = E.startItem(p, r, T0);
  assert.ok(it.kaart);
  assert.ok(E.isGoed(it, it.answer));
});
