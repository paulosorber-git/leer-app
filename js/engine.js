// Niveauregel, herhaling, sterren, stickers en oefentijd, voor elk vak.
// Bewust een vaste regel en geen lerend systeem (zie fase 5: AI-verordening).

import * as R3 from './rekenen-g3.js';
import * as L3 from './lezen-g3.js';
import * as R5 from './rekenen-g5.js';
import * as S5 from './spelling-g5.js';
import * as T5 from './topo-g5.js';
import * as E5 from './europa.js';

export const VAKKEN = {
  r3: { naam: 'Rekenen', groep: 3, mod: R3, start: { begin: 0, midden: 2, eind: 6 } },
  l3: { naam: 'Lezen', groep: 3, mod: L3, start: { begin: 0, midden: 2, eind: 4 } },
  r5: { naam: 'Rekenen', groep: 5, mod: R5, start: { begin: 0, midden: 2, eind: 5 } },
  s5: { naam: 'Spelling', groep: 5, mod: S5, start: { begin: 0, midden: 2, eind: 4 } },
  t5: { naam: 'Topografie', groep: 5, mod: T5, start: { begin: 0, midden: 1, eind: 2 }, kaart: true },
  // Europa staat niet als eigen kaart op het thuisscherm, maar onder Topografie.
  e5: { naam: 'Europa', groep: 5, mod: E5, start: { begin: 0, midden: 0, eind: 1 }, kaart: true, onder: 't5' }
};
export const VAK_IDS = Object.keys(VAKKEN);
export const GROEPEN = [3, 5];
export const vakkenVoor = (groep) => VAK_IDS.filter((v) => VAKKEN[v].groep === groep);
export const hoofdvakkenVoor = (groep) => vakkenVoor(groep).filter((v) => !VAKKEN[v].onder);
const ALLE_DOELEN = VAK_IDS.flatMap((v) => VAKKEN[v].mod.DOEL_IDS);
export const vakVanDoel = (doel) => VAK_IDS.find((v) => VAKKEN[v].mod.DOEL_IDS.includes(doel));

export const RONDE = 5;
export const OMHOOG_NA = 3; // 3 keer meteen goed op rij: een stap moeilijker
export const OMLAAG_NA = 2; // 2 keer helemaal fout op rij: een stap terug
export const HERHAAL_DAGEN = [1, 3, 7];
const DAG = 24 * 60 * 60 * 1000;

export const STARTPUNTEN = [
  { id: 'begin', label: () => 'Net begonnen' },
  { id: 'midden', label: () => 'Halverwege het jaar' },
  { id: 'eind', label: (groep) => `Bijna groep ${groep + 1}` }
];
export const startPos = (vak, id) => VAKKEN[vak].start[id] ?? 0;

export function dayKey(t) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function newProfile(now, { naam, groep = 3, startpunt = 'begin' }) {
  return migrate({
    v: 3,
    createdAt: now,
    consentAt: now,
    kind: { naam: naam.trim().slice(0, 20) || 'Sam', groep, maatje: 0 },
    settings: { limit: 20, voorlezen: true, schrift: 'verbonden', methode: '' },
    vakken: Object.fromEntries(VAK_IDS.map((v) => [v, { pos: VAKKEN[v].groep === groep ? startPos(v, startpunt) : 0 }])),
    doelen: {},
    review: [],
    stars: 0,
    rounds: 0,
    days: [],
    time: {},
    stickers: [],
    lastUsed: now
  });
}

// Profielen uit versie 0.1 (alleen rekenen) aanvullen voor de nieuwe vakken.
export function migrate(p) {
  if (!p) return p;
  if (!p.vakken) p.vakken = { r3: p.rekenen || { pos: 0 } };
  delete p.rekenen;
  // v0.2 gebruikte 'rekenen' en 'lezen' als naam (groep 3)
  if (p.vakken.rekenen) { p.vakken.r3 = p.vakken.rekenen; delete p.vakken.rekenen; }
  if (p.vakken.lezen) { p.vakken.l3 = p.vakken.lezen; delete p.vakken.lezen; }
  for (const v of VAK_IDS) if (!p.vakken[v]) p.vakken[v] = { pos: 0 };
  p.doelen = p.doelen || {};
  for (const id of ALLE_DOELEN) if (!p.doelen[id]) p.doelen[id] = { recent: [], tries: 0, beheerstOp: null };
  p.v = 3;
  return p;
}

export function isBeheerst(stat) {
  const last = stat.recent.slice(-10);
  return last.length >= 8 && last.filter((x) => x === 1).length >= 8;
}

export function minutesToday(p, now) {
  return Math.round(p.time[dayKey(now)] || 0);
}

export function limitReached(p, now) {
  return minutesToday(p, now) >= p.settings.limit;
}

export function huidigDoel(p, vak) {
  const mod = VAKKEN[vak].mod;
  return mod.DOELEN[p.vakken[vak].pos];
}

export function newRound(p, now, seed, vak = 'r3') {
  return { vak, i: 0, items: [], streak: 0, failStreak: 0, startedAt: now, seed, goed: 0, tweede: 0, fout: 0, sterren: 0, omhoog: false, terug: false, item: null, attempt: 0 };
}

// Kies de volgende opgave: eerst een herhaling van dit vak die aan de beurt is,
// op plek 4 iets van het vorige leerdoel, verder het huidige leerdoel.
export function nextItem(p, round, now) {
  const mod = VAKKEN[round.vak].mod;
  const used = round.items.map((it) => it.key);
  if (round.i === 0) {
    const due = p.review.filter((r) => r.due <= now && !used.includes(r.key) && mod.DOEL_IDS.includes(r.doel)).sort((x, y) => x.due - y.due)[0];
    if (due) return { ...mod.fromKey(due.key), isReview: true };
  }
  const pos = p.vakken[round.vak].pos;
  const doel = round.i === 3 && pos > 0 ? mod.DOEL_IDS[pos - 1] : mod.DOEL_IDS[pos];
  return mod.generate(doel, round.seed * 31 + round.i * 7 + p.rounds * 101, used);
}

export function startItem(p, round, now) {
  round.item = nextItem(p, round, now);
  round.items.push(round.item);
  round.attempt = 0;
  return round.item;
}

export const isGoed = (item, keuze) => String(keuze) === String(item.answer);

// uitkomst: 'goed' (meteen), 'tweede' (goed bij tweede kans), 'fout' (twee keer fout)
export function record(p, round, uitkomst, now) {
  const item = round.item;
  const mod = VAKKEN[round.vak].mod;
  const stat = p.doelen[item.doel];
  const wasBeheerst = isBeheerst(stat);
  stat.recent.push(uitkomst === 'goed' ? 1 : uitkomst === 'tweede' ? 0.5 : 0);
  stat.recent = stat.recent.slice(-10);
  stat.tries += 1;
  const events = {};
  if (!wasBeheerst && isBeheerst(stat)) {
    stat.beheerstOp = now;
    events.beheerst = item.doel;
  }

  const ster = uitkomst === 'goed' ? 2 : 1; // inzet telt altijd
  p.stars += ster;
  round.sterren += ster;
  round[uitkomst] += 1;

  // Herhaling na 1, 3 en 7 dagen
  const idx = p.review.findIndex((r) => r.key === item.key);
  if (uitkomst === 'fout') {
    const entry = { key: item.key, doel: item.doel, stage: 0, due: now + HERHAAL_DAGEN[0] * DAG };
    if (idx >= 0) p.review[idx] = entry;
    else p.review.push(entry);
  } else if (idx >= 0 && item.isReview) {
    const r = p.review[idx];
    if (uitkomst === 'goed') {
      r.stage += 1;
      if (r.stage >= HERHAAL_DAGEN.length) p.review.splice(idx, 1);
      else r.due = now + HERHAAL_DAGEN[r.stage] * DAG;
    } else {
      r.due = now + DAG;
    }
  }

  // Niveauregel, alleen voor opgaven van het huidige leerdoel van dit vak
  const vp = p.vakken[round.vak];
  if (item.doel === mod.DOEL_IDS[vp.pos] && !item.isReview) {
    round.streak = uitkomst === 'goed' ? round.streak + 1 : 0;
    round.failStreak = uitkomst === 'fout' ? round.failStreak + 1 : 0;
    if (round.streak >= OMHOOG_NA && vp.pos < mod.DOEL_IDS.length - 1) {
      vp.pos += 1;
      round.streak = 0;
      round.omhoog = true;
      events.omhoog = true;
    } else if (round.failStreak >= OMLAAG_NA && vp.pos > 0) {
      vp.pos -= 1;
      round.failStreak = 0;
      round.terug = true;
      events.terug = true;
    }
  }
  return events;
}

export function addTime(p, round, now) {
  const min = Math.min((now - round.startedAt) / 60000, 15);
  const k = dayKey(now);
  p.time[k] = (p.time[k] || 0) + Math.max(0, min);
  const keys = Object.keys(p.time).sort();
  for (const old of keys.slice(0, Math.max(0, keys.length - 60))) delete p.time[old];
}

export const STICKERS = {
  gold: { label: 'Gouden ster', rarity: 'GOUD · eerste rondje', how: 'Maak je eerste rondje af', test: (p) => p.rounds >= 1 },
  bronze: { label: 'Bosdiertje', rarity: 'BRONS · 5 rondjes', how: 'Maak 5 rondjes af', test: (p) => p.rounds >= 5 },
  emerald: { label: 'Smaragd van het bos', rarity: 'SMARAGD · 3 dagen', how: 'Oefen op 3 verschillende dagen', test: (p) => p.days.length >= 3 },
  chrome: { label: 'Robotkop', rarity: 'ZILVER · iets nieuws beheerst', how: 'Word heel goed in één onderdeel', test: (p) => Object.values(p.doelen).some((d) => d.beheerstOp) }
};
export const STICKER_ORDER = ['gold', 'bronze', 'emerald', 'chrome'];

export function finishRound(p, round, now) {
  p.rounds += 1;
  const k = dayKey(now);
  if (!p.days.includes(k)) p.days.push(k);
  p.days = p.days.slice(-60);
  addTime(p, round, now);
  p.lastUsed = now;
  const nieuw = STICKER_ORDER.find((s) => !p.stickers.includes(s) && STICKERS[s].test(p)) || null;
  if (nieuw) p.stickers.push(nieuw);
  return nieuw;
}

export function lastigeOpgaven(p, vak) {
  const ids = vak ? VAKKEN[vak].mod.DOEL_IDS : ALLE_DOELEN;
  return p.review.filter((r) => ids.includes(r.doel)).sort((a, b) => a.due - b.due).slice(0, 6);
}
