// Oefenstof rekenen groep 5: tafels, delen, rekenen tot 100 en 1000, klokkijken.
import { rng } from './rekenen-g3.js';

export const DOELEN = [
  { id: 'r5-tafel-a', naam: 'Tafels van 1, 2, 3, 4, 5 en 10', kort: 'Tafels 1-5, 10' },
  { id: 'r5-tafel-b', naam: 'Tafels van 6, 7, 8 en 9', kort: 'Tafels 6-9' },
  { id: 'r5-deel', naam: 'Deelsommen uit de tafels', kort: 'Delen' },
  { id: 'r5-plus100', naam: 'Optellen tot 100 over het tiental', kort: 'Plus tot 100' },
  { id: 'r5-min100', naam: 'Aftrekken tot 100 over het tiental', kort: 'Min tot 100' },
  { id: 'r5-klok', naam: 'Klokkijken: hele, halve en kwartier', kort: 'Klokkijken' },
  { id: 'r5-1000', naam: 'Getallen tot 1000', kort: 'Tot 1000' },
  { id: 'r5-plus1000', naam: 'Rekenen met tientallen tot 1000', kort: 'Tientallen tot 1000' }
];
export const DOEL_IDS = DOELEN.map((d) => d.id);
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));

const PICK = {
  'r5-tafel-a': (r) => `${int(r, 1, 10)}x${[1, 2, 3, 4, 5, 10][int(r, 0, 5)]}`,
  'r5-tafel-b': (r) => `${int(r, 2, 10)}x${int(r, 6, 9)}`,
  'r5-deel': (r) => { const b = int(r, 2, 9); return `${int(r, 2, 10) * b}:${b}`; },
  'r5-plus100': (r) => { let a = int(r, 12, 79); if (a % 10 === 0) a += 1; const au = a % 10; const bu = int(r, Math.max(10 - au, 1), 9); const bt = int(r, 0, Math.floor((99 - a - bu) / 10)); return `${a}+${bt * 10 + bu}`; },
  'r5-min100': (r) => { let a = int(r, 31, 98); if (a % 10 === 9) a -= 1; const au = a % 10; const bu = int(r, au + 1, 9); const bt = int(r, 1, Math.floor(a / 10) - 1); return `${a}-${bt * 10 + bu}`; },
  'r5-klok': (r) => `klok ${int(r, 1, 12)}:${[0, 15, 30, 45][int(r, 0, 3)]}`,
  'r5-1000': (r) => { const h = int(r, 1, 9), t = int(r, 0, 9), e = int(r, 0, 9); return `${h * 100}+${t * 10}+${e}`; },
  'r5-plus1000': (r) => {
    if (r() < 0.5) { const a = int(r, 11, 79) * 10; return `${a}+${int(r, 1, Math.floor((1000 - a) / 10) - 1) * 10}`; }
    const a = int(r, 21, 99) * 10; return `${a}-${int(r, 1, a / 10 - 1) * 10}`;
  }
};

export function solve(expr) {
  let m;
  if ((m = expr.match(/^(\d+)x(\d+)$/))) return +m[1] * +m[2];
  if ((m = expr.match(/^(\d+):(\d+)$/))) return +m[1] / +m[2];
  if ((m = expr.match(/^(\d+)\+(\d+)\+(\d+)$/))) return +m[1] + +m[2] + +m[3];
  if ((m = expr.match(/^(\d+)\+(\d+)$/))) return +m[1] + +m[2];
  if ((m = expr.match(/^(\d+)-(\d+)$/))) return +m[1] - +m[2];
  if ((m = expr.match(/^klok (\d+):(\d+)$/))) return tijdWoord(+m[1], +m[2]);
  throw new Error('Onbekende opgave: ' + expr);
}

const vol = (h) => ((h - 1 + 12) % 12) + 1;
export function tijdWoord(h, m) {
  if (m === 0) return `${h} uur`;
  if (m === 15) return `kwart over ${h}`;
  if (m === 30) return `half ${vol(h + 1)}`;
  return `kwart voor ${vol(h + 1)}`;
}

const nums = (expr) => (expr.match(/\d+/g) || []).map(Number);

function numOptions(doel, expr, ans) {
  const n = nums(expr);
  const t = [];
  if (doel === 'r5-tafel-a' || doel === 'r5-tafel-b') t.push(ans + n[1], ans - n[1]);
  if (doel === 'r5-deel') t.push(ans + 1, ans - 1);
  if (doel === 'r5-plus100') t.push(ans - 10, ans + 10);
  if (doel === 'r5-min100') t.push(ans + 10, ans - 10);
  if (doel === 'r5-1000') t.push(n[0] + n[2] * 10 + n[1] / 10, n[0] + n[1] + n[2] * 10);
  if (doel === 'r5-plus1000') t.push(ans + 100, ans - 100, ans + 10);
  const out = [];
  for (const v of t.concat([ans + 1, ans - 1, ans + 2, ans + 10])) {
    if (out.length === 2) break;
    if (Number.isInteger(v) && v >= 0 && v !== ans && !out.includes(v)) out.push(v);
  }
  return out.concat([ans]).sort((a, b) => a - b);
}

function klokOptions(h, m, r) {
  const ans = tijdWoord(h, m);
  const fout = [];
  if (m === 30) fout.push(`half ${h}`); // klassieke fout: half 3 in plaats van half 4
  if (m === 15) fout.push(`kwart voor ${h}`);
  if (m === 45) fout.push(`kwart over ${vol(h + 1)}`, `kwart voor ${h}`);
  if (m === 0) fout.push(`half ${h}`, `${vol(h + 1)} uur`);
  fout.push(tijdWoord(vol(h + 1), m), tijdWoord(vol(h + 11), m), tijdWoord(h, (m + 15) % 60));
  const out = [ans];
  for (const f of fout) if (out.length < 3 && !out.includes(f)) out.push(f);
  const k = Math.floor(r() * 3);
  return out.slice(k).concat(out.slice(0, k));
}

const HINT = {
  'r5-tafel-a': (a, b) => `Weet je ${Math.max(a - 1, 1)} × ${b}? Tel dan nog ${a === 1 ? 'niets' : b} verder.`,
  'r5-tafel-b': (a, b) => (a >= 5 ? `Begin bij 5 × ${b} = ${5 * b} en tel dan ${a - 5} keer ${b} erbij.` : `Weet je ${a} × ${b - 1}? Doe er dan ${a} bij.`),
  'r5-deel': (a, b) => `Welke keersom van ${b} geeft ${a}? Zeg de tafel van ${b} op.`,
  'r5-plus100': (a, b) => `Doe eerst de tientallen: ${a} + ${Math.floor(b / 10) * 10} = ${a + Math.floor(b / 10) * 10}. Dan nog ${b % 10} erbij, over het tiental heen.`,
  'r5-min100': (a, b) => `Haal eerst de tientallen eraf: ${a} − ${Math.floor(b / 10) * 10} = ${a - Math.floor(b / 10) * 10}. Dan nog ${b % 10} eraf.`,
  'r5-klok': () => 'Kijk eerst naar de grote wijzer: staat die boven, rechts, onder of links? Kijk dan naar de kleine wijzer.',
  'r5-1000': (h, t) => `${h} is ${h / 100} honderdtallen, ${t} is ${t / 10} tientallen. Zet ze achter elkaar.`,
  'r5-plus1000': (a, b, plus) => `Reken met tientallen: ${a / 10} ${plus ? '+' : '−'} ${b / 10} tientallen.`
};

export function build(doel, expr) {
  const answer = solve(expr);
  const item = { key: `${doel}|${expr}`, doel, expr, answer };
  const n = nums(expr);
  if (doel === 'r5-klok') {
    const r = rng(n[0] * 60 + n[1] + 7);
    Object.assign(item, { options: klokOptions(n[0], n[1], r), vraag: 'Hoe laat is het?', groot: '', say: 'Hoe laat is het?', hint: HINT[doel](), visual: { type: 'klok', h: n[0], m: n[1] }, altijdHulp: true });
    return item;
  }
  item.options = numOptions(doel, expr, answer);
  if (doel === 'r5-tafel-a' || doel === 'r5-tafel-b') Object.assign(item, { vraag: 'Hoeveel is het?', groot: `${n[0]} × ${n[1]}`, say: `${n[0]} keer ${n[1]}`, hint: HINT[doel](n[0], n[1]) });
  else if (doel === 'r5-deel') Object.assign(item, { vraag: 'Hoeveel is het?', groot: `${n[0]} : ${n[1]}`, say: `${n[0]} gedeeld door ${n[1]}`, hint: HINT[doel](n[0], n[1]) });
  else if (doel === 'r5-1000') Object.assign(item, { vraag: 'Welk getal is het samen?', groot: `${n[0]} + ${n[1]} + ${n[2]}`, say: `${n[0]} plus ${n[1]} plus ${n[2]}`, hint: HINT[doel](n[0], n[1]) });
  else {
    const plus = expr.includes('+');
    Object.assign(item, { vraag: plus ? 'Hoeveel is het samen?' : 'Hoeveel blijft er over?', groot: `${n[0]} ${plus ? '+' : '−'} ${n[1]}`, say: `${n[0]} ${plus ? 'plus' : 'min'} ${n[1]}`, hint: doel === 'r5-plus1000' ? HINT[doel](n[0], n[1], plus) : HINT[doel](n[0], n[1]) });
  }
  return item;
}

export function generate(doel, seed, vermijd = []) {
  const r = rng(seed);
  let expr = PICK[doel](r);
  for (let i = 0; i < 12 && vermijd.includes(`${doel}|${expr}`); i++) expr = PICK[doel](r);
  return build(doel, expr);
}

export function fromKey(key) {
  const i = key.indexOf('|');
  return build(key.slice(0, i), key.slice(i + 1));
}

export function validate(item) {
  const fouten = [];
  const { doel, expr, answer, options } = item;
  const n = nums(expr);
  if (solve(expr) !== answer) fouten.push('antwoord klopt niet');
  if (options.filter((o) => o === answer).length !== 1) fouten.push('antwoord niet precies één keer in de keuzes');
  if (new Set(options).size !== 3) fouten.push('niet 3 verschillende keuzes');
  if (doel !== 'r5-klok' && options.some((o) => !Number.isInteger(o) || o < 0)) fouten.push('keuze geen heel getal of negatief');
  const ok = {
    'r5-tafel-a': () => [1, 2, 3, 4, 5, 10].includes(n[1]) && n[0] >= 1 && n[0] <= 10,
    'r5-tafel-b': () => n[1] >= 6 && n[1] <= 9 && n[0] >= 2 && n[0] <= 10,
    'r5-deel': () => n[0] % n[1] === 0 && answer >= 2 && answer <= 10,
    'r5-plus100': () => (n[0] % 10) + (n[1] % 10) >= 10 && answer <= 100,
    'r5-min100': () => (n[0] % 10) < (n[1] % 10) && answer > 0,
    'r5-klok': () => n[0] >= 1 && n[0] <= 12 && [0, 15, 30, 45].includes(n[1]),
    'r5-1000': () => answer >= 100 && answer < 1000,
    'r5-plus1000': () => n[0] % 10 === 0 && n[1] % 10 === 0 && answer > 0 && answer < 1000
  }[doel];
  if (!ok || !ok()) fouten.push('past niet bij het leerdoel');
  return fouten;
}
