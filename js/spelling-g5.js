// Oefenstof spelling groep 5. Het kind ziet een zin met een gat en kiest de goede schrijfwijze.
// Met voorlezen aan hoort het kind de hele zin, net als bij een dictee.
import { rng } from './rekenen-g3.js';

export const DOELEN = [
  { id: 's5-dt', naam: 'd of t aan het eind (hond, kat)', kort: 'd of t' },
  { id: 's5-eiij', naam: 'ei of ij', kort: 'ei of ij' },
  { id: 's5-auou', naam: 'au of ou', kort: 'au of ou' },
  { id: 's5-ngnk', naam: 'ng of nk', kort: 'ng of nk' },
  { id: 's5-meervoud', naam: 'Meervoud: bomen of ballen', kort: 'Meervoud' },
  { id: 's5-iglijk', naam: 'Woorden op -ig en -lijk', kort: '-ig en -lijk' }
];
export const DOEL_IDS = DOELEN.map((d) => d.id);

// [woord, zin, extra] — extra is per categorie: verlengd woord, enkelvoud, ...
export const DT = [
  ['hond', 'De ___ blaft naar de postbode.', 'honden'], ['kat', 'De ___ ligt op de bank.', 'katten'],
  ['paard', 'Het ___ rent door de wei.', 'paarden'], ['brood', 'Ik eet een boterham met ___.', 'broden'],
  ['hand', 'Steek je ___ op.', 'handen'], ['tand', 'Mijn ___ zit los.', 'tanden'],
  ['bord', 'Zet het ___ op tafel.', 'borden'], ['kaart', 'We sturen oma een ___.', 'kaarten'],
  ['strand', 'We bouwen een kasteel op het ___.', 'stranden'], ['rat', 'Een ___ heeft een lange staart.', 'ratten'],
  ['wind', 'De ___ waait hard.', 'winden'], ['nest', 'De vogel zit in haar ___.', 'nesten'],
  ['hoed', 'Opa draagt een ___.', 'hoeden'], ['taart', 'Op mijn verjaardag eet ik ___.', 'taarten']
];
export const EIIJ = [
  ['trein', 'De ___ rijdt naar Utrecht.'], ['ijs', 'In de zomer eet ik een ___.'], ['klein', 'Een muis is heel ___.'],
  ['geit', 'De ___ eet gras.'], ['tijd', 'Het is ___ om naar bed te gaan.'], ['prijs', 'Wat is de ___ van dit boek?'],
  ['pijl', 'Volg de ___ naar de uitgang.'], ['plein', 'We spelen op het ___.'], ['wijk', 'Wij wonen in een nieuwe ___.'],
  ['ijzer', 'Een magneet trekt ___ aan.'], ['eind', 'Dit is het ___ van het verhaal.'], ['wei', 'De koeien staan in de ___.']
];
export const AUOU = [
  ['koud', 'Het is ___ buiten.'], ['blauw', 'De lucht is ___.'], ['oud', 'Opa is al heel ___.'], ['saus', 'Ik eet friet met ___.'],
  ['goud', 'De ring is van ___.'], ['pauw', 'Een ___ heeft mooie veren.'], ['hout', 'De tafel is van ___.'], ['auto', 'We gaan met de ___ op vakantie.'],
  ['vrouw', 'De ___ loopt met de hond.'], ['touw', 'We springen over het ___.'], ['kous', 'Ik heb een gat in mijn ___.'], ['lauw', 'Het badwater is ___.']
];
export const NGNK = [
  ['bank', 'Ik zit op een ___ in het park.'], ['koning', 'De ___ draagt een kroon.'], ['slang', 'De ___ sist.'],
  ['drank', 'Limonade is een lekkere ___.'], ['ring', 'Mama draagt een ___.'], ['vink', 'Een ___ is een klein vogeltje.'],
  ['jongen', 'De ___ speelt voetbal.'], ['denken', 'Ik moet even goed ___.'], ['zingen', 'We gaan een liedje ___.'],
  ['honger', 'Ik heb ___, wanneer gaan we eten?'], ['dank', '___ je wel voor het cadeau!'], ['bang', 'Ben jij ___ in het donker?']
];
// [meervoud, enkelvoud, zin, open?]
export const MEERVOUD = [
  ['bomen', 'boom', 'In het bos staan veel ___.', true], ['ballen', 'bal', 'In de kist liggen drie ___.', false],
  ['manen', 'maan', 'Sommige planeten hebben twee ___.', true], ['katten', 'kat', 'Bij de buren wonen twee ___.', false],
  ['benen', 'been', 'Een tafel heeft vier ___.', true], ['poppen', 'pop', 'Mijn zus speelt met haar ___.', false],
  ['ramen', 'raam', 'Het huis heeft grote ___.', true], ['bussen', 'bus', 'Op het station staan veel ___.', false],
  ['boten', 'boot', 'In de haven liggen ___.', true], ['pennen', 'pen', 'In mijn etui zitten ___.', false],
  ['muren', 'muur', 'De ___ zijn wit geverfd.', true], ['kippen', 'kip', 'Op de boerderij lopen ___.', false]
];
export const IGLIJK = [
  ['zonnig', 'Het is een ___ dag.'], ['vrolijk', 'Wat ben je ___ vandaag!'], ['gezellig', 'Het feest was heel ___.'],
  ['eerlijk', 'Een ___ spel is fijn.'], ['lastig', 'Deze som is ___.'], ['moeilijk', 'Dit raadsel is ___.'],
  ['grappig', 'De clown is ___.'], ['gevaarlijk', 'Een leeuw is ___.'], ['koppig', 'De ezel is ___.'],
  ['heerlijk', 'Die taart is ___.'], ['zuinig', 'Wees ___ met water.'], ['vriendelijk', 'De juf is heel ___.']
];

const LIJST = { 's5-dt': DT, 's5-eiij': EIIJ, 's5-auou': AUOU, 's5-ngnk': NGNK, 's5-meervoud': MEERVOUD, 's5-iglijk': IGLIJK };

// Foute schrijfwijzen volgens de fouten die kinderen echt maken.
export function foutVarianten(doel, w, extra) {
  if (doel === 's5-dt') {
    const end = w.slice(-1);
    const stam = w.slice(0, -1);
    return end === 'd' ? [stam + 't', stam + 'dt'] : [stam + 'd', stam + 'dt'];
  }
  if (doel === 's5-eiij') return w.includes('ei') ? [w.replace('ei', 'ij'), w.replace('ei', 'y')] : [w.replace('ij', 'ei'), w.replace('ij', 'y')];
  if (doel === 's5-auou') {
    const a = w.includes('au') ? w.replace('au', 'ou') : w.replace('ou', 'au');
    let b;
    if (/[dt]$/.test(w)) b = a.slice(0, -1) + (w.endsWith('d') ? 't' : 'd');
    else if (w.endsWith('w')) b = w.slice(0, -1);
    else b = w.replace('au', 'aw').replace('ou', 'ow');
    if (b === w || b === a) b = a + 'w';
    return [a, b];
  }
  if (doel === 's5-ngnk') {
    if (w.includes('nk')) return [w.replace('nk', 'ngk'), w.replace('nk', 'nck')];
    return [w.replace('ng', 'nk'), w.replace('ng', 'ngh')];
  }
  if (doel === 's5-meervoud') {
    const [enk, open] = extra;
    if (open) {
      const kort = w.replace(/([aeou])([^aeiou])en$/, '$1$2$2en');
      return [enk + 'en', kort];
    }
    const enkel = w.replace(/([^aeiou])\1en$/, '$1en');
    return [enkel, enk + 'e'];
  }
  if (doel === 's5-iglijk') return w.endsWith('ig') ? [w.slice(0, -2) + 'ug', w.slice(0, -2) + 'ich'] : [w.slice(0, -4) + 'lek', w.slice(0, -4) + 'luk'];
  return [];
}

const HINT = {
  's5-dt': (extra) => `Maak het woord langer: ${extra}. Hoor je dan een d of een t?`,
  's5-eiij': () => 'Ei en ij klinken hetzelfde. Dit is een weetwoord: denk aan hoe je het woord eerder hebt gezien.',
  's5-auou': () => 'Au en ou klinken hetzelfde. Ook dit is een weetwoord. Komt er een w achter? Denk aan blauw en touw.',
  's5-ngnk': () => 'Zeg het woord langzaam. Hoor je aan het eind een k? Dan schrijf je nk. Anders ng.',
  's5-meervoud': (extra) => (extra[1] ? `Zeg ${extra[0]} en dan het meervoud. Hoor je een lange klank? Dan schrijf je één klinker: bo-men.` : `Hoor je een korte klank, zoals in ${extra[0]}? Dan schrijf je de medeklinker dubbel: bal-len.`),
  's5-iglijk': (w) => (w.endsWith('ig') ? 'Aan het eind hoor je "ug", maar je schrijft altijd -ig.' : 'Aan het eind hoor je "luk", maar je schrijft altijd -lijk.')
};

export function build(doel, expr) {
  const idx = +expr.split(':')[1];
  const rij = LIJST[doel][idx];
  let w, zin, extra;
  if (doel === 's5-meervoud') { [w, , zin] = rij; extra = [rij[1], rij[3]]; }
  else { [w, zin, extra] = rij; }
  const r = rng(idx * 97 + doel.length * 13 + 5);
  const opts = [w, ...foutVarianten(doel, w, extra)];
  const k = Math.floor(r() * 3);
  const options = opts.slice(k).concat(opts.slice(0, k));
  const hint = doel === 's5-dt' ? HINT[doel](extra) : doel === 's5-meervoud' ? HINT[doel](extra) : doel === 's5-iglijk' ? HINT[doel](w) : HINT[doel]();
  return {
    key: `${doel}|${expr}`, doel, expr, answer: w, options,
    vraag: 'Welk woord is goed geschreven?', groot: zin, zin: true,
    say: zin.replace('___', w), hint
  };
}

export function generate(doel, seed, vermijd = []) {
  const r = rng(seed);
  const n = LIJST[doel].length;
  let expr = `${doel.slice(3)}:${Math.floor(r() * n)}`;
  for (let i = 0; i < 12 && vermijd.includes(`${doel}|${expr}`); i++) expr = `${doel.slice(3)}:${Math.floor(r() * n)}`;
  return build(doel, expr);
}

export function fromKey(key) {
  const i = key.indexOf('|');
  return build(key.slice(0, i), key.slice(i + 1));
}

export function validate(item) {
  const fouten = [];
  const { doel, answer, options } = item;
  if (options.filter((o) => o === answer).length !== 1) fouten.push('antwoord niet precies één keer');
  if (new Set(options).size !== 3) fouten.push('niet 3 verschillende keuzes');
  if (!item.groot.includes('___')) fouten.push('zin zonder gat');
  const ok = {
    's5-dt': () => /[dt]$/.test(answer),
    's5-eiij': () => /ei|ij/.test(answer),
    's5-auou': () => /au|ou/.test(answer),
    's5-ngnk': () => /ng|nk/.test(answer),
    's5-meervoud': () => answer.endsWith('en'),
    's5-iglijk': () => /(ig|lijk)$/.test(answer)
  }[doel];
  if (!ok || !ok()) fouten.push('past niet bij het leerdoel');
  return fouten;
}
