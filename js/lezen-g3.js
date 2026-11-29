// Oefenstof lezen groep 3 (technisch lezen, los van de leesmethode).
// Elke woordkaart weet uit welke klanken het woord bestaat, zodat de computer
// hakken, plakken en ontbrekende klanken zelf kan nakijken.

import { rng } from './rekenen-g3.js';

export const DOELEN = [
  { id: 'l3-hak', naam: 'Klanken hakken', kort: 'Hakken' },
  { id: 'l3-plak', naam: 'Klanken plakken', kort: 'Plakken' },
  { id: 'l3-plaatje', naam: 'Woordjes lezen', kort: 'Woord bij plaatje' },
  { id: 'l3-rijm', naam: 'Rijmen', kort: 'Rijmen' },
  { id: 'l3-klank', naam: 'Lange en lastige klanken', kort: 'aa, oe, ui, ij…' },
  { id: 'l3-zin', naam: 'Zinnetjes lezen', kort: 'Zinnetjes' }
];
export const DOEL_IDS = DOELEN.map((d) => d.id);

// Woorden met plaatje: klanken en woorden die erop lijken (echte woorden).
export const WOORDEN = {
  maan: { k: ['m', 'aa', 'n'], lijkt: ['man', 'raam'] },
  zon: { k: ['z', 'o', 'n'], lijkt: ['zoon', 'ton'] },
  vis: { k: ['v', 'i', 's'], lijkt: ['vos', 'mis'] },
  boom: { k: ['b', 'oo', 'm'], lijkt: ['boon', 'room'] },
  roos: { k: ['r', 'oo', 's'], lijkt: ['rook', 'boos'] },
  sok: { k: ['s', 'o', 'k'], lijkt: ['rok', 'zak'] },
  bal: { k: ['b', 'a', 'l'], lijkt: ['bel', 'bak'] },
  bus: { k: ['b', 'u', 's'], lijkt: ['bos', 'mus'] },
  kat: { k: ['k', 'a', 't'], lijkt: ['kam', 'rat'] },
  muis: { k: ['m', 'ui', 's'], lijkt: ['mus', 'huis'] },
  huis: { k: ['h', 'ui', 's'], lijkt: ['muis', 'haas'] },
  boek: { k: ['b', 'oe', 'k'], lijkt: ['boer', 'hoek'] },
  ijs: { k: ['ij', 's'], lijkt: ['eis', 'is'] },
  bed: { k: ['b', 'e', 'd'], lijkt: ['bad', 'bel'] },
  hoed: { k: ['h', 'oe', 'd'], lijkt: ['hoek', 'goed'] },
  pen: { k: ['p', 'e', 'n'], lijkt: ['pan', 'pin'] },
  mes: { k: ['m', 'e', 's'], lijkt: ['mos', 'mis'] },
  deur: { k: ['d', 'eu', 'r'], lijkt: ['duur', 'dier'] }
};
const PLAATJES = Object.keys(WOORDEN);

// Extra woorden om te hakken: hier zijn letters en klanken niet hetzelfde aantal.
const HAK_EXTRA = {
  lamp: ['l', 'a', 'm', 'p'],
  tent: ['t', 'e', 'n', 't'],
  vork: ['v', 'o', 'r', 'k'],
  kaas: ['k', 'aa', 's'],
  raam: ['r', 'aa', 'm'],
  koe: ['k', 'oe'],
  stoel: ['s', 't', 'oe', 'l'],
  fiets: ['f', 'ie', 't', 's']
};
const HAK = { ...Object.fromEntries(PLAATJES.map((w) => [w, WOORDEN[w].k])), ...HAK_EXTRA };

export const RIJM = [
  ['boom', 'room'], ['kat', 'mat'], ['huis', 'muis'], ['zon', 'ton'], ['bal', 'val'], ['bus', 'mus'],
  ['sok', 'rok'], ['maan', 'baan'], ['roos', 'doos'], ['hoed', 'goed'], ['mes', 'les'], ['pen', 'ren']
];

export const ZINNEN = [
  ['De ___ schijnt in de lucht.', 'zon'],
  ['De ___ zwemt in de sloot.', 'vis'],
  ['Ik lees een ___.', 'boek'],
  ['De ___ eet een stukje kaas.', 'muis'],
  ['Ik slaap in mijn ___.', 'bed'],
  ['Op mijn hoofd zit een ___.', 'hoed'],
  ['Ik doe een ___ aan mijn voet.', 'sok'],
  ['In de zomer eet ik een ___.', 'ijs'],
  ['Ik schop tegen de ___.', 'bal'],
  ['De ___ zegt miauw.', 'kat'],
  ['We gaan met de ___ naar het strand.', 'bus'],
  ['Ik schrijf met een ___.', 'pen']
];

const KLANKEN = ['aa', 'oo', 'oe', 'ui', 'ij', 'eu', 'ie', 'ei', 'ou'];
const LANG = ['maan', 'boom', 'roos', 'muis', 'huis', 'boek', 'hoed', 'ijs', 'deur'];

const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const rot = (r, arr) => { const k = Math.floor(r() * arr.length); return arr.slice(k).concat(arr.slice(0, k)); };

const PICK = {
  'l3-hak': (r) => `hak:${pick(r, Object.keys(HAK))}`,
  'l3-plak': (r) => `plak:${pick(r, PLAATJES)}`,
  'l3-plaatje': (r) => `pic:${pick(r, PLAATJES)}`,
  'l3-rijm': (r) => `rijm:${Math.floor(r() * RIJM.length)}`,
  'l3-klank': (r) => `klank:${pick(r, LANG)}`,
  'l3-zin': (r) => `zin:${Math.floor(r() * ZINNEN.length)}`
};

export function build(doel, expr) {
  const [soort, arg] = expr.split(':');
  const r = rng([...expr].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7));
  const item = { key: `${doel}|${expr}`, doel, expr };
  if (soort === 'hak') {
    const k = HAK[arg];
    const n = k.length;
    const letters = arg.length;
    const opts = [n];
    for (const v of [letters, n + 1, n - 1, n + 2]) if (v >= 1 && !opts.includes(v) && opts.length < 3) opts.push(v);
    Object.assign(item, {
      answer: String(n), options: opts.sort((a, b) => a - b).map(String),
      vraag: 'Hoeveel klanken hoor je?', groot: arg, say: `Hoeveel klanken hoor je in ${arg}?`,
      hint: `Zeg het woord heel langzaam en tik bij elke klank op tafel. Let op: ${k.find((x) => x.length > 1) ? `${k.find((x) => x.length > 1)} is één klank.` : 'elke letter is hier één klank.'}`,
      visual: { type: 'klankvak', parts: k }, klein: true
    });
  } else if (soort === 'plak') {
    const w = WOORDEN[arg];
    Object.assign(item, {
      answer: arg, options: rot(r, [arg, ...w.lijkt]),
      vraag: 'Plak de klanken. Welk woord is het?', groot: w.k.join(' · '), say: 'Plak de klanken aan elkaar. Welk woord is het?',
      hint: 'Zeg de klanken steeds sneller achter elkaar, tot je een woord hoort.', beeldNaHint: arg, klein: true
    });
  } else if (soort === 'pic') {
    const w = WOORDEN[arg];
    Object.assign(item, {
      answer: arg, options: rot(r, [arg, ...w.lijkt]),
      vraag: 'Welk woord hoort bij het plaatje?', groot: '', beeld: arg, say: 'Welk woord hoort bij het plaatje?',
      hint: 'Lees elk woord klank voor klank. Welk woord past bij wat je ziet?', visual: { type: 'klankvak', parts: w.k }
    });
  } else if (soort === 'rijm') {
    const [woord, rijm] = RIJM[+arg];
    const anders = RIJM.filter((p) => p[0] !== woord).map((p) => p[1]);
    const d1 = pick(r, anders);
    const d2 = pick(r, anders.filter((x) => x !== d1));
    Object.assign(item, {
      answer: rijm, options: rot(r, [rijm, d1, d2]),
      vraag: 'Welk woord rijmt?', groot: woord, say: `Welk woord rijmt op ${woord}?`,
      hint: `Rijmwoorden klinken aan het eind hetzelfde. Hoe klinkt het eind van ${woord}?`, klein: true
    });
  } else if (soort === 'klank') {
    const w = WOORDEN[arg];
    const lang = w.k.find((x) => x.length > 1);
    const gat = w.k.map((x) => (x === lang ? '__' : x)).join('');
    // ei/ij en au/ou klinken hetzelfde: die nooit samen als keuze (dat is spelling, geen lezen).
    const gelijk = { ij: 'ei', ei: 'ij', ou: 'au', au: 'ou' };
    const anderen = KLANKEN.filter((x) => x !== lang && x !== gelijk[lang]);
    const d1 = pick(r, anderen);
    const d2 = pick(r, anderen.filter((x) => x !== d1 && x !== gelijk[d1]));
    Object.assign(item, {
      answer: lang, options: rot(r, [lang, d1, d2]),
      vraag: 'Welke klank mist er?', groot: gat, beeld: arg, say: 'Welke klank mist er? Kijk goed naar het plaatje.',
      hint: 'Zeg het woord van het plaatje langzaam. Welke klank hoor je in het midden?', klein: true
    });
  } else if (soort === 'zin') {
    const [zin, woord] = ZINNEN[+arg];
    const anders = ZINNEN.map((z) => z[1]).filter((x) => x !== woord);
    const d1 = pick(r, anders);
    const d2 = pick(r, anders.filter((x) => x !== d1));
    Object.assign(item, {
      answer: woord, options: rot(r, [woord, d1, d2]),
      vraag: 'Welk woord past in de zin?', groot: zin, say: 'Welk woord past in de zin?',
      hint: 'Lees de zin met elk woord. Welke zin klopt?', zin: true, beeldNaHint: woord
    });
  } else {
    throw new Error('Onbekende opgave: ' + expr);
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

// Nakijken los van hoe de opgave gemaakt is.
export function validate(item) {
  const fouten = [];
  const { expr, answer, options } = item;
  const [soort, arg] = expr.split(':');
  if (options.filter((o) => o === answer).length !== 1) fouten.push('antwoord niet precies één keer in de keuzes');
  if (new Set(options).size !== options.length) fouten.push('dubbele keuzes');
  if (options.length !== 3) fouten.push('niet 3 keuzes');
  if (soort === 'hak') {
    const k = HAK[arg];
    if (!k || k.join('') !== arg) fouten.push('klanken vormen niet het woord');
    if (String(k.length) !== answer) fouten.push('aantal klanken klopt niet');
  }
  if (soort === 'plak' || soort === 'pic' || soort === 'klank') {
    const w = WOORDEN[arg];
    if (!w || w.k.join('') !== arg) fouten.push('klanken vormen niet het woord');
    if (soort !== 'klank' && answer !== arg) fouten.push('antwoord is niet het woord');
    if (soort !== 'klank' && options.some((o) => o !== arg && WOORDEN[arg].k.join('') === o)) fouten.push('afleider is hetzelfde woord');
  }
  if (soort === 'klank') {
    const w = WOORDEN[arg];
    const gevuld = item.groot.replace('__', answer);
    if (gevuld !== arg) fouten.push('ingevulde klank geeft niet het woord');
    if (options.filter((o) => item.groot.replace('__', o) === arg).length !== 1) fouten.push('meer dan één klank past');
    if (!w.k.includes(answer)) fouten.push('klank zit niet in het woord');
  }
  if (soort === 'rijm') {
    const [woord, rijm] = RIJM[+arg];
    const eind = (x) => x.slice(-Math.min(3, x.length - 1));
    if (answer !== rijm) fouten.push('verkeerd rijmwoord');
    if (eind(woord) !== eind(rijm) && woord.slice(-2) !== rijm.slice(-2)) fouten.push('rijmt niet');
    if (options.some((o) => o !== rijm && (o.slice(-3) === woord.slice(-3)))) fouten.push('afleider rijmt ook');
  }
  if (soort === 'zin') {
    const [zin, woord] = ZINNEN[+arg];
    if (answer !== woord || !zin.includes('___')) fouten.push('zin klopt niet');
  }
  if (!item.vraag || !item.hint) fouten.push('vraag of hint ontbreekt');
  return fouten;
}
