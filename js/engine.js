// Niveauregel, herhaling, sterren, stickers en oefentijd.
// Bewust een vaste regel en geen lerend systeem (zie fase 5: AI-verordening).

import { DOEL_IDS, generate, fromKey } from './rekenen-g3.js';

export const RONDE = 5;
export const OMHOOG_NA = 3; // 3 keer meteen goed op rij: een stap moeilijker
export const OMLAAG_NA = 2; // 2 keer helemaal fout op rij: een stap terug
export const HERHAAL_DAGEN = [1, 3, 7];
const DAG = 24 * 60 * 60 * 1000;

export const STARTPUNTEN = [
  { id: 'begin', label: 'Net begonnen', pos: 0 },
  { id: 'midden', label: 'Halverwege het jaar', pos: 2 },
  { id: 'eind', label: 'Bijna groep 4', pos: 6 }
];

export function dayKey(t) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function newProfile(now, { naam, groep = 3, startpunt = 'begin' }) {
  const sp = STARTPUNTEN.find((s) => s.id === startpunt) || STARTPUNTEN[0];
  return {
    v: 1,
    createdAt: now,
    consentAt: now,
    kind: { naam: naam.trim().slice(0, 20) || 'Sam', groep, maatje: 0 },
    settings: { limit: 20, voorlezen: true, schrift: 'verbonden', methode: '' },
    rekenen: { pos: sp.pos },
    doelen: Object.fromEntries(DOEL_IDS.map((id) => [id, { recent: [], tries: 0, beheerstOp: null }])),
    review: [],
    stars: 0,
    rounds: 0,
    days: [],
    time: {},
    stickers: [],
    lastUsed: now
  };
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

export function newRound(p, now, seed) {
  return { i: 0, items: [], streak: 0, failStreak: 0, startedAt: now, seed, goed: 0, tweede: 0, fout: 0, sterren: 0, omhoog: false, terug: false, item: null, attempt: 0 };
}

// Kies de volgende opgave: eerst een herhaling die aan de beurt is, op plek 4 iets
// van het vorige leerdoel, verder het huidige leerdoel.
export function nextItem(p, round, now) {
  const used = round.items.map((it) => it.key);
  if (round.i === 0) {
    const due = p.review.filter((r) => r.due <= now && !used.includes(r.key)).sort((x, y) => x.due - y.due)[0];
    if (due) return { ...fromKey(due.key), isReview: true };
  }
  const pos = p.rekenen.pos;
  const doel = round.i === 3 && pos > 0 ? DOEL_IDS[pos - 1] : DOEL_IDS[pos];
  return generate(doel, round.seed * 31 + round.i * 7 + p.rounds * 101, used);
}

export function startItem(p, round, now) {
  round.item = nextItem(p, round, now);
  round.items.push(round.item);
  round.attempt = 0;
  return round.item;
}

// uitkomst: 'goed' (meteen), 'tweede' (goed bij tweede kans), 'fout' (twee keer fout)
export function record(p, round, uitkomst, now) {
  const item = round.item;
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

  // Niveauregel, alleen voor opgaven van het huidige leerdoel
  if (item.doel === DOEL_IDS[p.rekenen.pos] && !item.isReview) {
    round.streak = uitkomst === 'goed' ? round.streak + 1 : 0;
    round.failStreak = uitkomst === 'fout' ? round.failStreak + 1 : 0;
    if (round.streak >= OMHOOG_NA && p.rekenen.pos < DOEL_IDS.length - 1) {
      p.rekenen.pos += 1;
      round.streak = 0;
      round.omhoog = true;
      events.omhoog = true;
    } else if (round.failStreak >= OMLAAG_NA && p.rekenen.pos > 0) {
      p.rekenen.pos -= 1;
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
  // Bewaar alleen de laatste 60 dagen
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
  // Eén verrassing per rondje, en nooit een trekking: de regels staan in het verzamelboek.
  const nieuw = STICKER_ORDER.find((s) => !p.stickers.includes(s) && STICKERS[s].test(p)) || null;
  if (nieuw) p.stickers.push(nieuw);
  return nieuw;
}

export function lastigeOpgaven(p) {
  return p.review.slice().sort((a, b) => a.due - b.due).slice(0, 6);
}
