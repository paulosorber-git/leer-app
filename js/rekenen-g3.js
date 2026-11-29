// Oefenstof rekenen groep 3.
// Elke opgave komt uit een vaste vorm per leerdoel. De sleutel (doel|expr) beschrijft
// de opgave volledig, zodat een opgave later precies zo terug kan komen (herhaling)
// en zodat de computer elke opgave kan nakijken (zie validate en de tests).

export const DOELEN = [
  { id: 'r3-tel10', naam: 'Tellen tot 10', kort: 'Stippen tellen' },
  { id: 'r3-split10', naam: 'Splitsen tot 10', kort: 'Splitsen' },
  { id: 'r3-plus10', naam: 'Optellen tot 10', kort: 'Plus tot 10' },
  { id: 'r3-min10', naam: 'Aftrekken tot 10', kort: 'Min tot 10' },
  { id: 'r3-plus20', naam: 'Optellen tot 20, niet over de 10', kort: 'Plus tot 20' },
  { id: 'r3-min20', naam: 'Aftrekken tot 20, niet over de 10', kort: 'Min tot 20' },
  { id: 'r3-over10plus', naam: 'Optellen over de 10', kort: 'Plus over de 10' },
  { id: 'r3-over10min', naam: 'Aftrekken over de 10', kort: 'Min over de 10' },
  { id: 'r3-tot100', naam: 'Getallen tot 100', kort: 'Tot 100' }
];

export const DOEL_IDS = DOELEN.map((d) => d.id);

// Kleine, voorspelbare toevalsgenerator (mulberry32), zodat opgaven herhaalbaar zijn.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));

// 1. Kies een opgave (expr) per leerdoel.
const PICK = {
  'r3-tel10': (r) => `tel ${int(r, 1, 10)}`,
  'r3-split10': (r) => {
    const t = int(r, 3, 10);
    return `${t}=${int(r, 1, t - 1)}+?`;
  },
  'r3-plus10': (r) => {
    const a = int(r, 1, 9);
    return `${a}+${int(r, 1, 10 - a)}`;
  },
  'r3-min10': (r) => {
    const a = int(r, 2, 10);
    return `${a}-${int(r, 1, a)}`;
  },
  'r3-plus20': (r) => {
    if (r() < 0.25) return `10+${int(r, 1, 9)}`;
    const a = 10 + int(r, 1, 8);
    return `${a}+${int(r, 1, 9 - (a - 10))}`;
  },
  'r3-min20': (r) => {
    const a = 10 + int(r, 1, 9);
    if (r() < 0.15) return `${a}-10`;
    return `${a}-${int(r, 1, a - 10)}`;
  },
  'r3-over10plus': (r) => {
    const a = int(r, 2, 9);
    return `${a}+${int(r, 11 - a, 9)}`;
  },
  'r3-over10min': (r) => {
    const a = int(r, 11, 18);
    return `${a}-${int(r, a - 10 + 1, 9)}`;
  },
  'r3-tot100': (r) => {
    const k = int(r, 0, 2);
    if (k === 0) return `na ${int(r, 10, 98)}`;
    if (k === 1) return `voor ${int(r, 11, 99)}`;
    const a = 10 * int(r, 1, 8);
    return `${a}+${10 * int(r, 1, (100 - a) / 10)}`;
  }
};

// Het antwoord volgt uit de expr zelf, los van de vorm die de opgave maakte.
export function solve(expr) {
  let m;
  if ((m = expr.match(/^tel (\d+)$/))) return +m[1];
  if ((m = expr.match(/^(\d+)=(\d+)\+\?$/))) return +m[1] - +m[2];
  if ((m = expr.match(/^(\d+)\+(\d+)$/))) return +m[1] + +m[2];
  if ((m = expr.match(/^(\d+)-(\d+)$/))) return +m[1] - +m[2];
  if ((m = expr.match(/^na (\d+)$/))) return +m[1] + 1;
  if ((m = expr.match(/^voor (\d+)$/))) return +m[1] - 1;
  throw new Error('Onbekende opgave: ' + expr);
}

const nums = (expr) => (expr.match(/\d+/g) || []).map(Number);

// Typische fouten eerst, daarna buren van het antwoord.
function distractors(doel, expr, ans) {
  const [a, b] = nums(expr);
  const typical = [];
  if (doel === 'r3-over10plus') typical.push(ans - 10);
  if (doel === 'r3-over10min') typical.push(ans + 10, b - (a - 10));
  if (doel === 'r3-split10') typical.push(a);
  if (doel === 'r3-min10' || doel === 'r3-min20') typical.push(a + b);
  if (doel === 'r3-tot100' && expr.startsWith('na')) typical.push(a + 10);
  if (doel === 'r3-tot100' && expr.startsWith('voor')) typical.push(a + 1);
  if (doel === 'r3-tot100' && expr.includes('+')) typical.push(ans + 10, ans - 10);
  const near = [ans + 1, ans - 1, ans + 2, ans - 2, ans + 3];
  const max = doel === 'r3-tot100' ? 100 : 20;
  const out = [];
  for (const v of typical.concat(near)) {
    if (out.length === 2) break;
    if (Number.isInteger(v) && v >= 0 && v <= max && v !== ans && !out.includes(v)) out.push(v);
  }
  return out;
}

const HINT = {
  'r3-tel10': () => 'Tel de stippen één voor één. Wijs ze aan met je vinger.',
  'r3-split10': (t, a) => `Hoeveel moet er nog bij ${a} om ${t} te maken? Kijk naar de lege rondjes.`,
  'r3-plus10': (a, b) => `Begin bij ${a} en tel er ${b} bij.`,
  'r3-min10': (a, b) => `Je hebt er ${a}. Haal er ${b} weg. Hoeveel blijven er over?`,
  'r3-plus20': (a, b) => (a === 10 ? `Je hebt 10 en er komen ${b} bij. Tel verder vanaf 10.` : `Kijk eerst naar de losse: ${a - 10} + ${b} = ${a - 10 + b}. De 10 blijft staan.`),
  'r3-min20': (a, b) => (b === 10 ? 'Haal het hele tiental weg. Hoeveel losse blijven er over?' : `Haal ${b} weg van de ${a - 10} losse. De 10 blijft staan.`),
  'r3-over10plus': (a, b) => `Maak eerst 10: ${a} + ${10 - a} = 10. Dan nog ${b - (10 - a)} erbij.`,
  'r3-over10min': (a, b) => `Ga eerst terug naar 10: ${a} − ${a - 10} = 10. Dan nog ${b - (a - 10)} eraf.`
};

// 2. Bouw de opgave uit doel en expr.
export function build(doel, expr) {
  const answer = solve(expr);
  const n = nums(expr);
  const item = { key: `${doel}|${expr}`, doel, expr, answer };
  item.options = distractors(doel, expr, answer).concat([answer]).sort((x, y) => x - y);
  if (doel === 'r3-tel10') {
    Object.assign(item, { vraag: 'Hoeveel stippen zie je?', groot: '', say: 'Hoeveel stippen zie je?', hint: HINT[doel](), visual: { type: 'frame', parts: [{ n: n[0], kind: 'a' }] }, altijdHulp: true });
  } else if (doel === 'r3-split10') {
    const [t, a] = n;
    Object.assign(item, { vraag: 'Hoeveel moet er nog bij?', groot: `${t} = ${a} + ?`, say: `${t} is ${a} en hoeveel?`, hint: HINT[doel](t, a), visual: { type: 'frame', parts: [{ n: a, kind: 'a' }, { n: t - a, kind: 'leeg' }] } });
  } else if (doel === 'r3-tot100') {
    if (expr.startsWith('na')) Object.assign(item, { vraag: 'Welk getal komt erna?', groot: `${n[0]}, ?`, say: `Welk getal komt na ${n[0]}?`, hint: 'Zeg het getal hardop en tel één verder.', visual: { type: 'lijn', from: n[0] - 3, to: n[0] + 3, vraag: n[0] + 1 } });
    else if (expr.startsWith('voor')) Object.assign(item, { vraag: 'Welk getal komt ervoor?', groot: `?, ${n[0]}`, say: `Welk getal komt voor ${n[0]}?`, hint: 'Tel één terug.', visual: { type: 'lijn', from: n[0] - 3, to: n[0] + 3, vraag: n[0] - 1 } });
    else Object.assign(item, { vraag: 'Hoeveel is het samen?', groot: `${n[0]} + ${n[1]}`, say: `${n[0]} plus ${n[1]}`, hint: `Tel in tientallen: ${n[0]}, en dan nog ${n[1] / 10} tientallen erbij.`, visual: { type: 'staven', a: n[0] / 10, b: n[1] / 10 } });
  } else {
    const [a, b] = n;
    const plus = expr.includes('+');
    Object.assign(item, {
      vraag: plus ? 'Hoeveel is het samen?' : 'Hoeveel blijft er over?',
      groot: `${a} ${plus ? '+' : '−'} ${b}`,
      say: `${a} ${plus ? 'plus' : 'min'} ${b}`,
      hint: HINT[doel](a, b),
      visual: { type: 'frame', parts: plus ? [{ n: a, kind: 'a' }, { n: b, kind: 'b' }] : [{ n: a - b, kind: 'a' }, { n: b, kind: 'weg' }] }
    });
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

// 3. Nakijken: klopt de opgave bij het leerdoel en zijn de keuzes eerlijk?
export function validate(item) {
  const fouten = [];
  const { doel, expr, answer, options } = item;
  const n = nums(expr);
  if (solve(expr) !== answer) fouten.push('antwoord klopt niet');
  if (options.filter((o) => o === answer).length !== 1) fouten.push('antwoord niet precies één keer in de keuzes');
  if (new Set(options).size !== options.length) fouten.push('dubbele keuzes');
  if (options.length !== 3) fouten.push('niet 3 keuzes');
  if (options.some((o) => !Number.isInteger(o) || o < 0)) fouten.push('keuze negatief of geen heel getal');
  const [a, b] = n;
  const ok = {
    'r3-tel10': () => a >= 1 && a <= 10,
    'r3-split10': () => a <= 10 && b >= 1 && b < a,
    'r3-plus10': () => a >= 1 && b >= 1 && a + b <= 10,
    'r3-min10': () => a <= 10 && b >= 1 && b <= a,
    'r3-plus20': () => a >= 10 && a < 20 && b >= 1 && (a % 10) + b <= 9,
    'r3-min20': () => a > 10 && a < 20 && (b === 10 || (b >= 1 && b <= a - 10)),
    'r3-over10plus': () => a <= 9 && b <= 9 && a + b > 10,
    'r3-over10min': () => a > 10 && a <= 18 && b <= 9 && a - b < 10,
    'r3-tot100': () => answer >= 10 && answer <= 100
  }[doel];
  if (!ok || !ok()) fouten.push('past niet bij het leerdoel');
  if (!item.vraag || !item.hint) fouten.push('vraag of hint ontbreekt');
  return fouten;
}
