// Topografie Europa: landen, hoofdsteden en vlaggen. Ook een vlieggame, op de kaart van Europa.
import { rng } from './rekenen-g3.js';
import { LANDEN, LAND_NAMEN, liggingEU } from './kaart-eu.js';
import { VLAG_LANDEN } from './vlaggen.js';

export const DOELEN = [
  { id: 'e5-land-a', naam: 'Bekende landen van Europa', kort: 'Bekende landen' },
  { id: 'e5-land-b', naam: 'Alle landen van Europa', kort: 'Alle landen' },
  { id: 'e5-vlag-kies', naam: 'Welke vlag hoort bij het land', kort: 'Vlag kiezen' },
  { id: 'e5-hoofd', naam: 'Hoofdsteden van Europa', kort: 'Hoofdsteden' },
  { id: 'e5-vlag', naam: 'Van welk land is deze vlag', kort: 'Vlag zoeken' }
];
export const DOEL_IDS = DOELEN.map((d) => d.id);

export const BEKEND = ['Nederland', 'België', 'Duitsland', 'Frankrijk', 'Verenigd Koninkrijk', 'Spanje', 'Italië', 'Portugal', 'Zwitserland', 'Oostenrijk', 'Polen', 'Denemarken', 'Noorwegen', 'Zweden', 'Finland', 'Griekenland', 'Turkije', 'Rusland', 'Ierland', 'IJsland', 'Oekraïne', 'Luxemburg'];

// Hoe de vlag eruitziet, in woorden. Ook voor het ontdekken.
export const KLEUREN = {
  Nederland: 'rood, wit en blauw, liggend', België: 'zwart, geel en rood, staand', Duitsland: 'zwart, rood en goud, liggend',
  Frankrijk: 'blauw, wit en rood, staand', Italië: 'groen, wit en rood, staand', Ierland: 'groen, wit en oranje, staand',
  Luxemburg: 'rood, wit en lichtblauw, liggend', Oostenrijk: 'rood, wit en rood, liggend', Hongarije: 'rood, wit en groen, liggend',
  Bulgarije: 'wit, groen en rood, liggend', Estland: 'blauw, zwart en wit, liggend', Litouwen: 'geel, groen en rood, liggend',
  Letland: 'donkerrood met een smalle witte streep', Polen: 'wit boven en rood onder', Oekraïne: 'blauw boven en geel onder',
  Rusland: 'wit, blauw en rood, liggend', Roemenië: 'blauw, geel en rood, staand', Moldavië: 'blauw, geel en rood, met een adelaar',
  Denemarken: 'rood met een wit kruis', Zweden: 'blauw met een geel kruis', Noorwegen: 'rood met een blauw kruis met witte rand',
  Finland: 'wit met een blauw kruis', IJsland: 'blauw met een rood kruis met witte rand', Zwitserland: 'vierkant, rood met een wit kruis',
  Griekenland: 'blauwe en witte strepen met een wit kruis', Tsjechië: 'wit en rood met een blauwe driehoek', Slowakije: 'wit, blauw en rood met een wapen met een dubbel kruis',
  Slovenië: 'wit, blauw en rood met een wapen met een berg', Kroatië: 'rood, wit en blauw met een rood-wit geblokt wapen', Servië: 'rood, blauw en wit met een wapen met een adelaar',
  'Bosnië en Herzegovina': 'blauw met een gele driehoek en witte sterren', Montenegro: 'rood met een gouden rand en een gouden adelaar', 'Noord-Macedonië': 'rood met een gele zon',
  Albanië: 'rood met een zwarte adelaar met twee koppen', Kosovo: 'blauw met een gouden kaart en zes witte sterren', Cyprus: 'wit met een oranje eiland',
  Malta: 'wit en rood, staand, met een klein kruis', Portugal: 'groen en rood met een geel rondje', Spanje: 'rood, breed geel en rood, met een wapen',
  Turkije: 'rood met een witte maan en ster', 'Verenigd Koninkrijk': 'blauw met rode en witte kruizen', 'Wit-Rusland': 'rood en groen met een wit-rode rand'
};

const LIJKT_OP = {
  Nederland: ['Luxemburg', 'Rusland', 'Frankrijk'], Luxemburg: ['Nederland', 'Rusland'], Rusland: ['Nederland', 'Slovenië', 'Slowakije'],
  Frankrijk: ['Nederland', 'Italië'], België: ['Duitsland', 'Roemenië'], Duitsland: ['België', 'Litouwen'], Italië: ['Ierland', 'Hongarije'],
  Ierland: ['Italië', 'Hongarije'], Hongarije: ['Italië', 'Bulgarije'], Bulgarije: ['Hongarije', 'Litouwen'], Roemenië: ['Moldavië', 'België'],
  Moldavië: ['Roemenië', 'België'], Polen: ['Oostenrijk', 'Letland'], Oostenrijk: ['Letland', 'Polen'], Letland: ['Oostenrijk', 'Polen'],
  Estland: ['Rusland', 'Litouwen'], Litouwen: ['Bulgarije', 'Duitsland'], Oekraïne: ['Zweden', 'Roemenië'], Denemarken: ['Zwitserland', 'Noorwegen'],
  Zwitserland: ['Denemarken', 'Malta'], Noorwegen: ['IJsland', 'Denemarken'], IJsland: ['Noorwegen', 'Finland'], Finland: ['Zweden', 'IJsland'],
  Zweden: ['Finland', 'Oekraïne'], Griekenland: ['Finland', 'Bosnië en Herzegovina'], Tsjechië: ['Slowakije', 'Rusland'], Slowakije: ['Slovenië', 'Rusland'],
  Slovenië: ['Slowakije', 'Servië'], Servië: ['Rusland', 'Kroatië'], Kroatië: ['Servië', 'Slowakije'], 'Bosnië en Herzegovina': ['Kosovo', 'Oekraïne'],
  Kosovo: ['Bosnië en Herzegovina', 'Cyprus'], Cyprus: ['Kosovo', 'Malta'], Montenegro: ['Albanië', 'Noord-Macedonië'], Albanië: ['Montenegro', 'Turkije'],
  'Noord-Macedonië': ['Montenegro', 'Spanje'], Malta: ['Polen', 'Zwitserland'], Portugal: ['Spanje', 'Italië'], Spanje: ['Portugal', 'Noord-Macedonië'],
  Turkije: ['Albanië', 'Zwitserland'], 'Verenigd Koninkrijk': ['IJsland', 'Noorwegen'], 'Wit-Rusland': ['Litouwen', 'Hongarije']
};

const opsomming = (l) => (l.length <= 1 ? l.join('') : `${l.slice(0, -1).join(', ')} en ${l[l.length - 1]}`);
export function burenTekst(naam) {
  const b = LANDEN[naam].buren;
  if (!b.length) return `${naam} is een eiland of ligt op een eiland.`;
  return `Het grenst aan ${opsomming(b.slice(0, 3))}${b.length > 3 ? ' en nog meer landen' : ''}.`;
}

const kies = (r, lijst) => lijst[Math.floor(r() * lijst.length)];
const PICK = {
  'e5-land-a': (r) => `land:${kies(r, BEKEND)}`,
  'e5-land-b': (r) => `land:${kies(r, LAND_NAMEN)}`,
  'e5-vlag-kies': (r) => `vk:${kies(r, LAND_NAMEN)}`,
  'e5-hoofd': (r) => `hoofd:${kies(r, LAND_NAMEN)}`,
  'e5-vlag': (r) => `vlag:${kies(r, LAND_NAMEN)}`
};

function vlagOpties(naam, r) {
  const opts = [naam];
  for (const n of LIJKT_OP[naam] || []) if (opts.length < 3 && !opts.includes(n)) opts.push(n);
  while (opts.length < 3) { const n = kies(r, LAND_NAMEN); if (!opts.includes(n)) opts.push(n); }
  const k = Math.floor(r() * 3);
  return opts.slice(k).concat(opts.slice(0, k));
}

export function build(doel, expr) {
  const i = expr.indexOf(':');
  const soort = expr.slice(0, i);
  const naam = expr.slice(i + 1);
  const l = LANDEN[naam];
  const item = { key: `${doel}|${expr}`, doel, expr, answer: naam, options: [] };
  const waar = `${naam} ligt in ${liggingEU(l.c)}. ${burenTekst(naam)}`;
  if (soort === 'land') {
    return Object.assign(item, { vraag: 'Vlieg naar het land', groot: naam, say: `Vlieg naar ${naam}.`, hint: waar, kaart: { id: 'eu', modus: 'land' } });
  }
  if (soort === 'hoofd') {
    return Object.assign(item, {
      vraag: 'Van welk land is dit de hoofdstad?', groot: l.hoofdstad, say: `${l.hoofdstad} is de hoofdstad van welk land? Vlieg erheen.`,
      hint: `${l.hoofdstad} ligt in ${liggingEU(l.cap)}. ${burenTekst(naam)}`, kaart: { id: 'eu', modus: 'land' }
    });
  }
  if (soort === 'vlag') {
    return Object.assign(item, {
      vraag: 'Van welk land is deze vlag?', groot: '', vlag: naam, say: 'Van welk land is deze vlag? Vlieg erheen.',
      hint: `Dit land ligt in ${liggingEU(l.c)} en de hoofdstad is ${l.hoofdstad}.`, kaart: { id: 'eu', modus: 'land' }
    });
  }
  const r = rng(naam.length * 31 + naam.charCodeAt(0) * 7 + naam.charCodeAt(naam.length - 1));
  return Object.assign(item, {
    vraag: 'Welke vlag hoort bij dit land?', groot: naam, say: `Welke vlag hoort bij ${naam}?`, options: vlagOpties(naam, r), optieVlag: true,
    hint: `De vlag van ${naam} is ${KLEUREN[naam]}.`
  });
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
  if (!LANDEN[item.answer]) fouten.push('onbekend land');
  if (!VLAG_LANDEN.includes(item.answer)) fouten.push('geen vlag');
  if (!KLEUREN[item.answer]) fouten.push('geen beschrijving van de vlag');
  if (item.doel === 'e5-land-a' && !BEKEND.includes(item.answer)) fouten.push('geen bekend land');
  if (item.doel === 'e5-vlag-kies') {
    if (item.options.filter((o) => o === item.answer).length !== 1) fouten.push('antwoord niet precies één keer');
    if (new Set(item.options).size !== 3) fouten.push('niet 3 verschillende vlaggen');
    if (item.options.some((o) => !VLAG_LANDEN.includes(o))) fouten.push('keuze zonder vlag');
  } else if (!item.kaart) fouten.push('geen kaart');
  if (!item.hint || !item.vraag) fouten.push('vraag of hint ontbreekt');
  return fouten;
}

// Afstand tussen twee landen, van hoofdstad tot hoofdstad.
export function kmTussenLanden(a, b) {
  const p = LANDEN[a], q = LANDEN[b];
  const R = 6371, t = Math.PI / 180;
  const dLat = (q.lat - p.lat) * t, dLon = (q.lon - p.lon) * t;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(p.lat * t) * Math.cos(q.lat * t) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}
