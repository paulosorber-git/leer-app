// Topografie Nederland (groep 5): de vlieggame. Het kind tikt op de kaart en de helikopter vliegt erheen.
import { rng } from './rekenen-g3.js';
import { PROVINCIES, STEDEN, HOOFDSTEDEN, provNaam, ligging } from './kaart-nl.js';

export const DOELEN = [
  { id: 't5-prov', naam: 'De 12 provincies', kort: 'Provincies' },
  { id: 't5-hoofd', naam: 'De hoofdsteden van de provincies', kort: 'Hoofdsteden' },
  { id: 't5-hoofd-prov', naam: 'Welke hoofdstad hoort bij welke provincie', kort: 'Stad bij provincie' },
  { id: 't5-stad', naam: 'Grote steden', kort: 'Grote steden' }
];
export const DOEL_IDS = DOELEN.map((d) => d.id);

const PROV_IDS = Object.keys(PROVINCIES);
const ALLE_STEDEN = Object.keys(STEDEN);
const GROTE_STEDEN = ALLE_STEDEN.filter((s) => !STEDEN[s].hoofd);

const PICK = {
  't5-prov': (r) => `prov:${PROV_IDS[Math.floor(r() * PROV_IDS.length)]}`,
  't5-hoofd': (r) => `hoofd:${HOOFDSTEDEN[Math.floor(r() * HOOFDSTEDEN.length)]}`,
  't5-hoofd-prov': (r) => `hp:${HOOFDSTEDEN[Math.floor(r() * HOOFDSTEDEN.length)]}`,
  't5-stad': (r) => `stad:${GROTE_STEDEN[Math.floor(r() * GROTE_STEDEN.length)]}`
};

export function build(doel, expr) {
  const i = expr.indexOf(':');
  const soort = expr.slice(0, i);
  const naam = expr.slice(i + 1);
  const item = { key: `${doel}|${expr}`, doel, expr, options: [] };
  if (soort === 'prov') {
    const p = PROVINCIES[naam];
    return Object.assign(item, {
      answer: naam, vraag: 'Vlieg naar de provincie', groot: provNaam(naam), say: `Vlieg naar de provincie ${provNaam(naam)}.`,
      hint: `${provNaam(naam)} ligt in ${ligging(p.c)}.`, kaart: { modus: 'prov', steden: [] }
    });
  }
  const s = STEDEN[naam];
  if (soort === 'hoofd') {
    return Object.assign(item, {
      answer: naam, vraag: 'Vlieg naar de hoofdstad', groot: naam, say: `Vlieg naar ${naam}.`,
      hint: `${naam} is de hoofdstad van ${provNaam(s.prov)}. Die provincie ligt in ${ligging(PROVINCIES[s.prov].c)}.`,
      kaart: { modus: 'stad', steden: HOOFDSTEDEN }
    });
  }
  if (soort === 'hp') {
    return Object.assign(item, {
      answer: s.prov, vraag: 'Van welke provincie is dit de hoofdstad?', groot: naam, say: `Van welke provincie is ${naam} de hoofdstad? Tik op de provincie.`,
      hint: `${naam} ligt in ${ligging(s.xy)}.`, kaart: { modus: 'prov', steden: [] }
    });
  }
  return Object.assign(item, {
    answer: naam, vraag: 'Vlieg naar de stad', groot: naam, say: `Vlieg naar ${naam}.`,
    hint: `${naam} ligt in de provincie ${provNaam(s.prov)}, in ${ligging(s.xy)}.`,
    kaart: { modus: 'stad', steden: ALLE_STEDEN }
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

// Waar ligt een antwoord op de kaart (voor de helikopter en de afstand)?
export function punt(id) {
  if (PROVINCIES[id]) return PROVINCIES[id].c;
  if (STEDEN[id]) return STEDEN[id].xy;
  return null;
}

export function validate(item) {
  const fouten = [];
  if (!punt(item.answer)) fouten.push('antwoord staat niet op de kaart');
  if (item.kaart.modus === 'stad' && !item.kaart.steden.includes(item.answer)) fouten.push('stad niet zichtbaar op de kaart');
  if (item.kaart.modus === 'prov' && !PROVINCIES[item.answer]) fouten.push('geen provincie');
  if (item.doel === 't5-hoofd-prov') {
    const stad = item.expr.split(':')[1];
    if (!STEDEN[stad].hoofd || STEDEN[stad].prov !== item.answer) fouten.push('hoofdstad hoort niet bij deze provincie');
  }
  if (!item.hint || !item.vraag) fouten.push('vraag of hint ontbreekt');
  return fouten;
}
