import { esc } from './dom.js';
import { plaatje } from './plaatjes.js';
import * as E from './engine.js';
import { loadProfile, saveProfile, saveNow, clearProfile, askPersistent } from './store.js';
import { speak, canSpeak, stopSpeaking, setVoice, dutchVoices, loadAudio } from './speech.js';
import { mountSticker } from './sticker.js';
import { visualSvg } from './visual.js';
import { KAART_W, KAART_H, PROVINCIES, STEDEN, provNaam, kmTussen, kmTussenPunten } from './kaart-nl.js';
import { punt } from './topo-g5.js';
import { tijdWoord } from './rekenen-g5.js';

const VAK_STIJL = {
  r3: { tag: 'tag-blauw', kaart: 'vak-reken' },
  l3: { tag: 'tag-groen', kaart: 'vak-lezen' },
  r5: { tag: 'tag-blauw', kaart: 'vak-reken' },
  s5: { tag: 'tag-oranje', kaart: 'vak-spelling' },
  t5: { tag: 'tag-teal', kaart: 'vak-topo' }
};
const eersteVak = () => E.vakkenVoor(profile.kind.groep)[0];
// Waar de helikopter nu staat; het volgende vluchtje start hier.
let heliPlek = [KAART_W / 2, KAART_H / 2];

const app = document.getElementById('app');
let profile = null;
let round = null;
let ui = { screen: 'laden' };
let cleanups = [];
const now = () => Date.now();

const MAATJES = [
  { label: 'Ster', d: 'M50 8 L61 37 L93 38 L68 58 L77 90 L50 72 L23 90 L32 58 L7 38 L39 37 Z', fill: '#FFD45C' },
  { label: 'Robot', d: 'M24 24 H76 A6 6 0 0 1 82 30 V80 A6 6 0 0 1 76 86 H24 A6 6 0 0 1 18 80 V30 A6 6 0 0 1 24 24 Z M46 24 V12 H54 V24', fill: '#8FC1DE' },
  { label: 'Bolletje', d: 'M14 54 A36 36 0 1 0 86 54 A36 36 0 1 0 14 54 Z', fill: '#A7D7A0' }
];

function maatje(i, size, blij = false, label = 'Jouw maatje') {
  const m = MAATJES[i] || MAATJES[0];
  const mond = blij ? 'M40 58q10 10 20 0' : 'M42 60q8 7 16 0';
  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${esc(label)}"><path d="${m.d}" fill="${m.fill}" stroke="#2E2418" stroke-width="4" stroke-linejoin="round"/><circle cx="41" cy="50" r="4.5" fill="#2E2418"/><circle cx="59" cy="50" r="4.5" fill="#2E2418"/><path d="${mond}" fill="none" stroke="#2E2418" stroke-width="3.2" stroke-linecap="round"/></svg>`;
}

const STAR = '<svg width="24" height="24" viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,8 61,37 93,38 68,58 77,90 50,72 23,90 32,58 7,38 39,37" fill="#FFD45C" stroke="#2E2418" stroke-width="7" stroke-linejoin="round"/></svg>';
const SPEAKER = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
const LOCK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

const LOOKS = { gold: 'goud', chrome: 'zilver', emerald: 'smaragd', bronze: 'brons' };
function sticker(kind, tilt = 0) {
  const s = E.STICKERS[kind];
  return `<div class="sticker sticker-${kind}" style="transform: rotate(${tilt}deg)"><div class="sticker-card"><div class="sticker-sheen"></div><div class="sticker-label"><span class="sticker-name">${esc(s.label)}</span><span class="sticker-rarity">${esc(s.rarity)}</span></div></div><canvas data-sticker="${kind}" aria-hidden="true"></canvas><span class="sr-only">Sticker ${esc(s.label)}, ${LOOKS[kind]}</span></div>`;
}

const speakBtn = (text) => (canSpeak() && profile?.settings.voorlezen !== false ? `<button class="icon-btn" data-act="say" data-arg="${esc(text)}" aria-label="Lees voor">${SPEAKER}</button>` : '');

function toonOpgave(key) {
  const [doel, expr] = key.split('|');
  const vak = E.vakVanDoel(doel);
  if (vak === 's5' || vak === 't5') {
    try { return E.VAKKEN[vak].mod.fromKey(key).say.replace(/ Tik op de provincie\.$/, ''); } catch (e) { return expr; }
  }
  if (vak === 'r5') {
    if (expr.startsWith('klok ')) { const [h, m] = expr.slice(5).split(':').map(Number); return 'klokkijken: ' + tijdWoord(h, m); }
    return expr.replace('x', ' × ').replace(':', ' : ').replace(/\+/g, ' + ').replace('-', ' − ');
  }
  const [soort, arg] = expr.split(':');
  const lees = { hak: 'klanken hakken: ', plak: 'plakken: ', pic: 'woord bij plaatje: ', klank: 'klank in: ' };
  if (lees[soort]) return lees[soort] + arg;
  if (soort === 'rijm' || soort === 'zin') return soort === 'rijm' ? 'rijmen' : 'zinnetje lezen';
  return expr.replace('=', ' = ').replace('-', ' − ').replace('+', ' + ').replace('tel ', 'tellen: ');
}

// Een antwoord zoals het kind het leest (provincie-id Fryslân heet in de app Friesland).
const toonAntwoord = (it, a) => (it.kaart && PROVINCIES[a] ? provNaam(a) : String(a));

const HELI = '<g class="heli-body" transform="translate(0 -26) scale(1.35)"><ellipse cx="0" cy="0" rx="17" ry="11" fill="#E8574A" stroke="#2E2418" stroke-width="3"/><path d="M15 -2 L36 -6 L36 2 L15 4 Z" fill="#E8574A" stroke="#2E2418" stroke-width="2.5" stroke-linejoin="round"/><ellipse cx="-6" cy="-2" rx="7" ry="5" fill="#BFE3F5" stroke="#2E2418" stroke-width="2"/><line x1="-12" y1="14" x2="12" y2="14" stroke="#2E2418" stroke-width="3" stroke-linecap="round"/><line x1="0" y1="-11" x2="0" y2="-16" stroke="#2E2418" stroke-width="3"/><g class="rotor"><line x1="-26" y1="-17" x2="26" y2="-17" stroke="#2E2418" stroke-width="4" stroke-linecap="round"/></g></g>';

// De kaart van Nederland voor de vlieggame.
function kaartSvg(it, klaar) {
  const k = it.kaart;
  const goedId = it.answer;
  const fout = ui.wrong;
  const provKlik = k.modus === 'prov' && !klaar;
  let out = `<svg class="nl-kaart" viewBox="0 0 ${KAART_W} ${KAART_H}" role="group" aria-label="Kaart van Nederland">`;
  for (const [id, p] of Object.entries(PROVINCIES)) {
    let cls = 'prov';
    if (k.modus === 'prov' && klaar && id === goedId) cls += ' goed';
    else if (k.modus === 'prov' && id === fout) cls += ' mis';
    const attrs = provKlik ? ` data-act="kies" data-arg="${esc(id)}" role="button" tabindex="0" aria-label="${esc(provNaam(id))}"` : '';
    out += `<path class="${cls}${provKlik ? ' klik' : ''}" d="${p.d}"${attrs}/>`;
  }
  // Na het antwoord: de namen van de provincies erbij, om van te leren.
  if (klaar && k.modus === 'prov') {
    for (const [id, p] of Object.entries(PROVINCIES)) out += `<text class="prov-naam${id === goedId ? ' sterk' : ''}" x="${p.c[0]}" y="${p.c[1]}" text-anchor="middle">${esc(provNaam(id))}</text>`;
  }
  const hp = it.expr.startsWith('hp:') ? it.expr.slice(3) : null;
  if (hp) {
    const [x, y] = STEDEN[hp].xy;
    out += `<circle class="stip vast" cx="${x}" cy="${y}" r="9"/><text class="stad-naam sterk" x="${x + 13}" y="${y + 6}">${esc(hp)}</text>`;
  }
  if (k.modus === 'stad') {
    for (const naam of k.steden) {
      const [x, y] = STEDEN[naam].xy;
      let cls = 'stip';
      if (klaar && naam === goedId) cls += ' goed';
      else if (naam === fout) cls += ' mis';
      const klik = !klaar ? ` data-act="kies" data-arg="${esc(naam)}" role="button" tabindex="0" aria-label="${esc(naam)}"` : '';
      out += `<g class="stad${klaar ? '' : ' klik'}"${klik}><circle class="raak" cx="${x}" cy="${y}" r="23"/><circle class="${cls}" cx="${x}" cy="${y}" r="${naam === goedId && klaar ? 10 : 7.5}"/></g>`;
      if (klaar && (naam === goedId || naam === fout)) out += `<text class="stad-naam${naam === goedId ? ' sterk' : ''}" x="${x + 13}" y="${y + 6}">${esc(naam)}</text>`;
    }
  }
  const [hx, hy] = ui.heliVan || heliPlek;
  out += `<g class="heli" style="transform: translate(${hx}px, ${hy}px)">${HELI}</g>`;
  return out + '</svg>';
}

// Waar je landde en hoe ver dat van het goede antwoord is.
function landing(it, keuze) {
  if (it.kaart.modus === 'stad') return `Je landde in ${keuze}. Dat is ${kmTussen(STEDEN[keuze], STEDEN[it.answer])} km van ${it.answer}.`;
  return `Je landde in ${provNaam(keuze)}. Dat is ongeveer ${kmTussenPunten(PROVINCIES[keuze].c, PROVINCIES[it.answer].c)} km van ${provNaam(it.answer)}.`;
}

// ---------- schermen ----------

const screens = {
  laden: () => '<main class="center"><p class="muted">Even laden…</p></main>',

  start: () => `
    <main class="center row-wrap gap-xl">
      <div class="intro">
        <h1 class="tag tag-geel">Welkom!</h1>
        <p class="lead">Eerst even iets voor de ouder of verzorger. Daarna mag je kind zelf verder.</p>
        <p class="muted">We bewaren alleen een bijnaam, de groep en wat je kind oefent, op dit apparaat. Geen achternaam, foto, geboortedatum of locatie. Geen reclame en niets te koop.</p>
      </div>
      <form class="card form" data-form="start">
        <label class="field"><span>Bijnaam van je kind</span><input name="naam" maxlength="20" autocomplete="off" value="${esc(ui.naam || '')}" placeholder="Bijvoorbeeld Sam" required></label>
        <fieldset class="field"><legend>Groep</legend>
          <div class="chips">${E.GROEPEN.map((g) => `<button type="button" class="chip ${(ui.groep || 3) === g ? 'on' : ''}" aria-pressed="${(ui.groep || 3) === g}" data-act="groep" data-arg="${g}">Groep ${g}</button>`).join('')}</div>
        </fieldset>
        <fieldset class="field"><legend>Waar is je kind ongeveer in het schooljaar?</legend>
          <div class="chips">${E.STARTPUNTEN.map((s) => `<button type="button" class="chip ${ui.startpunt === s.id ? 'on' : ''}" aria-pressed="${ui.startpunt === s.id}" data-act="startpunt" data-arg="${s.id}">${s.label(ui.groep || 3)}</button>`).join('')}</div>
          <small class="muted">Geen zorgen: de app past het niveau daarna zelf aan.</small>
        </fieldset>
        <label class="check"><input type="checkbox" name="ok" ${ui.ok ? 'checked' : ''}><span>Ik ben de ouder of verzorger en geef toestemming om de voortgang van mijn kind op dit apparaat te bewaren.</span></label>
        <button class="btn btn-primary" type="submit" ${ui.ok ? '' : 'disabled'}>Verder naar je kind</button>
      </form>
    </main>`,

  maatje: () => `
    <main class="center col gap-l">
      <h1 class="tag tag-geel">Hoi ${esc(profile.kind.naam)}! Kies je maatje</h1>
      <div class="row-wrap gap-l">${MAATJES.map((m, i) => `<button class="maatje-kies ${profile.kind.maatje === i ? 'on' : ''}" aria-pressed="${profile.kind.maatje === i}" data-act="kiesMaatje" data-arg="${i}">${maatje(i, 140, false, m.label)}<span>${m.label}</span></button>`).join('')}</div>
      <button class="btn btn-primary" data-act="home">Klaar, op naar mijn eiland</button>
    </main>`,

  home: () => {
    const t = now();
    const op = E.limitReached(profile, t);
    const trees = Math.min(12, Math.floor(profile.stars / 4));
    const spots = [[150, 190], [210, 160], [290, 150], [360, 170], [420, 205], [180, 240], [250, 215], [330, 230], [400, 255], [120, 260], [470, 250], [300, 275]];
    return `
    <main class="page">
      <header class="bar">
        ${maatje(profile.kind.maatje, 64)}
        <h1 class="title">Hoi ${esc(profile.kind.naam)}!</h1>
        <span class="pill">${STAR}<span>${profile.stars} sterren</span></span>
        <button class="btn btn-ghost small" data-act="slot">${LOCK}Ouders</button>
      </header>
      <div class="home-grid">
        <div class="col gap-l">
          ${op ? `<section class="card pauze"><h2>Je oefentijd voor vandaag is op</h2><p>Morgen kun je weer oefenen. Je eiland en je stickers blijven bewaard.</p></section>` : E.vakkenVoor(profile.kind.groep).map((v) => `
          <button class="vak ${VAK_STIJL[v].kaart}" data-act="ronde" data-arg="${v}">
            <span class="tag ${VAK_STIJL[v].tag}">${E.VAKKEN[v].naam}</span>
            <span class="vak-titel">${esc(E.huidigDoel(profile, v).naam)}</span>
            <span class="vak-sub">${E.VAKKEN[v].kaart ? 'Vlieggame · 5 vluchtjes' : '5 opgaven'}</span>
          </button>`).join('')}
        </div>
        <section class="eiland">
          <span class="tag tag-wit">Jouw eiland</span>
          <div class="eiland-kaart">
            <svg viewBox="0 0 560 360" aria-hidden="true">
              <path d="M40 230 Q60 140 170 128 Q250 80 350 118 Q470 120 520 210 Q540 290 420 310 Q280 340 150 312 Q30 300 40 230 Z" fill="#B9D89A" stroke="#2E2418" stroke-width="3"/>
              <path d="M60 262 Q150 300 280 302 Q420 304 500 248" fill="none" stroke="#E9DFC4" stroke-width="12" stroke-linecap="round"/>
              ${spots.slice(0, trees).map((p, i) => `<g transform="translate(${p[0] - 23} ${p[1] - 62})"><rect x="19" y="40" width="8" height="20" fill="#8A5A2B" stroke="#2E2418" stroke-width="2"/><path d="M23 4 L42 40 H4 Z" fill="${['#3E7A3A', '#5E9E4A', '#2F6B45'][i % 3]}" stroke="#2E2418" stroke-width="2.5" stroke-linejoin="round"/></g>`).join('')}
            </svg>
          </div>
          <div class="eiland-voet">
            <p>${trees === 0 ? 'Elke keer dat je oefent, groeit er iets op je eiland.' : `Er staan ${trees} ${trees === 1 ? 'boom' : 'bomen'} op je eiland. Bij elke 4 sterren komt er een bij.`}</p>
            <button class="btn btn-primary" data-act="boek">Verzamelboek (${profile.stickers.length})</button>
          </div>
        </section>
      </div>
    </main>`;
  },

  oefenen: () => {
    const it = round.item;
    const klaar = ui.fb === 'goed' || ui.fb === 'uitleg';
    const hulp = it.altijdHulp || ui.fb === 'hint' || ui.fb === 'uitleg';
    const fbText = {
      '': 'Kies het goede antwoord.',
      goed: round.attempt === 0 ? 'Goed zo! Meteen goed.' : 'Goed zo! Het lukte met de tweede kans.',
      hint: `Bijna. ${it.hint} Probeer het nog een keer.`,
      uitleg: `Het goede antwoord is ${toonAntwoord(it, it.answer)}. Deze komt later nog een keer terug.`
    }[ui.fb || ''];
    const kaartFb = it.kaart && ui.wrong != null && ui.fb !== 'goed' ? landing(it, ui.wrong) + ' ' : '';
    const fbTekst = it.kaart ? ({
      '': it.kaart.modus === 'prov' ? 'Tik op de provincie op de kaart.' : 'Tik op de goede stip op de kaart.',
      goed: round.attempt === 0 ? 'Goed geland! Meteen goed.' : 'Goed geland! Het lukte met de tweede kans.',
      hint: `${kaartFb}${it.hint} Probeer het nog een keer.`,
      uitleg: `${kaartFb}Kijk, hier ligt ${toonAntwoord(it, it.answer)}. Deze komt later nog een keer terug.`
    }[ui.fb || '']) : fbText;
    return `
    <main class="page oefen">
      <header class="bar">
        <span class="tag ${VAK_STIJL[round.vak].tag}">${E.VAKKEN[round.vak].naam}</span>
        <span class="muted">${esc(E.VAKKEN[round.vak].mod.DOELEN.find((d) => d.id === it.doel).kort)}${it.isReview ? ' · herhaling' : ''}</span>
        <ol class="dots" aria-label="Opgave ${round.i + 1} van ${E.RONDE}">${Array.from({ length: E.RONDE }, (_, i) => `<li class="${i < round.i ? 'done' : i === round.i ? 'now' : ''}"></li>`).join('')}</ol>
        <button class="btn btn-ghost small" data-act="stop"><span class="lang">Stoppen mag altijd</span><span class="kort">Stoppen</span></button>
      </header>
      <section class="card opgave${it.kaart ? ' met-kaart' : ''}">
        <div class="row gap-m"><h1 class="vraag">${esc(it.vraag)}</h1>${speakBtn(it.groot ? it.say : it.vraag)}</div>
        ${it.beeld || (it.beeldNaHint && (ui.fb === 'hint' || klaar)) ? `<div class="beeld">${plaatje(it.beeld || it.beeldNaHint)}</div>` : ''}
        ${it.groot ? `<p class="groot${it.zin ? ' zin' : it.klein ? ' woord' : ''}">${esc(it.groot)}</p>` : ''}
        ${hulp && it.visual ? `<div class="hulp">${visualSvg(it.visual)}</div>` : ''}
        ${it.kaart ? `<div class="kaart-wrap">${kaartSvg(it, klaar)}</div>` : ''}
        ${it.kaart ? '' : `<div class="opties${typeof it.answer === 'string' ? ' woorden' : ''}">${it.options.map((o) => {
          let cls = '';
          if (klaar && E.isGoed(it, o)) cls = 'goed';
          else if (String(o) === String(ui.wrong) && ui.fb !== 'goed') cls = 'mis';
          return `<button class="optie ${cls}" data-act="kies" data-arg="${esc(o)}" ${klaar ? 'aria-disabled="true"' : ''}>${esc(o)}</button>`;
        }).join('')}</div>`}
      </section>
      <div class="feedback" aria-live="polite">
        ${maatje(profile.kind.maatje, 88, ui.fb === 'goed')}
        <p class="bubbel bubbel-${ui.fb || 'leeg'}">${esc(fbTekst)}</p>
        ${klaar ? `<button class="btn btn-primary" data-act="volgende" autofocus>${round.i >= E.RONDE - 1 ? 'Ronde afmaken' : 'Volgende'}</button>` : ''}
      </div>
    </main>`;
  },

  klaar: () => {
    const op = E.limitReached(profile, now());
    return `
    <main class="center row-wrap gap-xl">
      <div class="col gap-m klaar-tekst">
        <h1 class="tag tag-geel">Rondje klaar!</h1>
        <section class="card col gap-s">
          <p>Je hebt ${E.RONDE} opgaven gedaan.</p>
          <p><b>${round.goed}</b> meteen goed, <b>${round.tweede}</b> met een tweede kans.</p>
          <p>${round.omhoog ? 'Je ging een stapje omhoog. Knap!' : round.terug ? 'We oefenen nog even iets makkelijker. Zo leer je het goed.' : 'Je hebt goed doorgezet.'}</p>
          <p><b>+${round.sterren} sterren</b> voor je eiland.</p>
        </section>
        ${op ? '<p class="card pauze">Je oefentijd voor vandaag is op. Morgen weer!</p>' : ''}
        <div class="row gap-m">
          ${op ? '' : `<button class="btn btn-ghost" data-act="ronde" data-arg="${round.vak}">Nog een rondje</button>`}
          <button class="btn btn-primary" data-act="tot-morgen">Klaar voor vandaag</button>
        </div>
      </div>
      ${ui.nieuw ? `<div class="col gap-m center-x"><p class="verrassing">Verrassing!</p>${sticker(ui.nieuw, 3)}</div>` : `<div>${maatje(profile.kind.maatje, 200, true)}</div>`}
    </main>`;
  },

  totmorgen: () => `
    <main class="center col gap-m">
      ${maatje(profile.kind.maatje, 180, true, 'Jouw maatje zwaait')}
      <h1 class="tag tag-geel">Tot morgen, ${esc(profile.kind.naam)}!</h1>
      <p class="lead">Je maatje bewaart je eiland.</p>
      <button class="btn btn-ghost" data-act="home">Terug naar mijn eiland</button>
    </main>`,

  boek: () => `
    <main class="page">
      <header class="bar">
        <h1 class="tag tag-geel">Mijn verzamelboek</h1>
        <button class="btn btn-ghost small push" data-act="home">Terug naar mijn eiland</button>
      </header>
      <div class="boek">
        ${E.STICKER_ORDER.map((k, i) => (profile.stickers.includes(k) ? `<div class="slot">${sticker(k, [3, -2, 2, -3][i])}</div>` : `<div class="slot"><div class="leeg-slot"><span>?</span><p>${esc(E.STICKERS[k].how)}</p></div></div>`)).join('')}
        <div class="slot"><div class="leeg-slot later"><span>?</span><p>Komt later: vlaggen</p></div></div>
        <div class="slot"><div class="leeg-slot later"><span>?</span><p>Komt later: schrijven</p></div></div>
      </div>
    </main>`,

  slot: () => `
    <main class="center">
      <section class="card form slot-card">
        <h1 class="h2">Alleen voor ouders</h1>
        <p>Houd de knop 3 seconden ingedrukt.</p>
        <button class="btn btn-primary hold" data-hold="ouders"><span class="hold-fill" aria-hidden="true"></span><span class="hold-text">${LOCK}Ingedrukt houden</span></button>
        <button class="btn btn-ghost" data-act="home">Terug</button>
      </section>
    </main>`,

  ouders: () => {
    const t = now();
    const lastig = E.lastigeOpgaven(profile);
    return `
    <main class="page ouders">
      <header class="bar">
        <h1 class="h2">Ouderoverzicht · ${esc(profile.kind.naam)}, groep ${profile.kind.groep}</h1>
        <button class="btn btn-primary small push" data-act="home">Terug naar je kind</button>
      </header>
      <div class="ouder-grid">
        <section class="panel">
          <h2>Vandaag en totaal</h2>
          <p>Vandaag ${E.minutesToday(profile, t)} minuten · ${profile.rounds} rondjes in totaal · ${profile.days.length} ${profile.days.length === 1 ? 'dag' : 'dagen'} geoefend</p>
          ${E.vakkenVoor(profile.kind.groep).map((v) => `
          <h2>${E.VAKKEN[v].naam}</h2>
          <ul class="doelen">${E.VAKKEN[v].mod.DOELEN.map((d, i) => {
            const st = profile.doelen[d.id];
            const pos = profile.vakken[v].pos;
            const status = st.beheerstOp ? 'beheerst' : i === pos ? 'nu bezig' : st.tries > 0 ? 'geoefend' : i < pos ? 'overgeslagen' : 'nog niet';
            return `<li class="doel doel-${status.replace(' ', '-')}"><span>${esc(d.naam)}</span><span>${status}</span></li>`;
          }).join('')}</ul>`).join('')}
          <h2>Komt terug om te herhalen</h2>
          ${lastig.length ? `<ul class="lastig">${lastig.map((r) => `<li>${esc(toonOpgave(r.key))}</li>`).join('')}</ul>` : '<p class="muted">Niets. Opgaven die met een tweede kans goed gaan, tellen niet als lastig.</p>'}
        </section>
        <section class="panel">
          <h2>Instellingen</h2>
          <p class="label">Oefentijd per dag</p>
          <div class="chips">${[10, 15, 20, 30].map((v) => `<button class="chip ${profile.settings.limit === v ? 'on' : ''}" aria-pressed="${profile.settings.limit === v}" data-act="limit" data-arg="${v}">${v} min</button>`).join('')}</div>
          <p class="label">Voorlezen</p>
          <div class="chips"><button class="chip ${profile.settings.voorlezen ? 'on' : ''}" aria-pressed="${profile.settings.voorlezen}" data-act="voorlezen" data-arg="1">Aan</button><button class="chip ${!profile.settings.voorlezen ? 'on' : ''}" aria-pressed="${!profile.settings.voorlezen}" data-act="voorlezen" data-arg="0">Uit</button></div>
          ${canSpeak() ? '' : '<small class="muted">Dit apparaat kan niet voorlezen.</small>'}
          ${dutchVoices().length ? `<label class="label" for="stem">Stem van het apparaat</label>
          <div class="row gap-s"><select id="stem" data-field="stem">${[{ id: '', label: 'Automatisch (vrouwenstem als die er is)' }, ...dutchVoices()].map((v) => `<option value="${esc(v.id)}" ${(profile.settings.stem || '') === v.id ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}</select><button class="btn btn-ghost small" data-act="probeerStem">Probeer</button></div>
          <small class="muted">Tip voor iPhone en iPad: download in Instellingen › Toegankelijkheid › Gesproken materiaal › Stemmen › Nederlands de stem Claire (Verbeterd).</small>` : ''}
          <p class="label">Groep</p>
          <div class="chips">${E.GROEPEN.map((g) => `<button class="chip ${profile.kind.groep === g ? 'on' : ''}" aria-pressed="${profile.kind.groep === g}" data-act="zetGroep" data-arg="${g}">Groep ${g}</button>`).join('')}</div>
          <small class="muted">De voortgang van elke groep blijft bewaard als je wisselt.</small>
          ${E.vakkenVoor(profile.kind.groep).map((v) => `<p class="label">Startpunt ${E.VAKKEN[v].naam.toLowerCase()}</p>
          <div class="chips">${E.STARTPUNTEN.map((s) => `<button class="chip" data-act="zetStart" data-arg="${v}:${s.id}">${s.label(profile.kind.groep)}</button>`).join('')}</div>
          <small class="muted">Nu: ${esc(E.huidigDoel(profile, v).naam)}</small>`).join('')}
          <p class="label">Bijnaam</p>
          <form class="row gap-s" data-form="naam"><input name="naam" maxlength="20" value="${esc(profile.kind.naam)}" aria-label="Bijnaam"><button class="btn btn-ghost small" type="submit">Opslaan</button></form>
        </section>
        <section class="panel">
          <h2>Gegevens</h2>
          <p class="muted">Alles staat alleen op dit apparaat: de bijnaam, de groep, het maatje en de voortgang. Er gaat niets naar internet. Wis je de browsergegevens, dan is de voortgang weg; bewaar daarom af en toe een kopie.</p>
          <button class="btn btn-ghost" data-act="export">Kopie downloaden</button>
          <button class="btn btn-ghost" data-act="kopieer">Kopie naar klembord</button>
          ${ui.exportNote ? `<p class="muted" role="status">${esc(ui.exportNote)}</p>` : ''}
          <button class="btn btn-gevaar" data-act="wisVraag">Alles verwijderen</button>
          ${ui.wisVraag ? `<div class="bevestig" role="alertdialog" aria-labelledby="wis-t"><p id="wis-t"><b>Weet je het zeker?</b> De bijnaam, de voortgang, het eiland en alle stickers worden verwijderd. Dit kan niet ongedaan worden.</p><div class="row gap-s"><button class="btn btn-gevaar" data-act="wis">Ja, verwijder alles</button><button class="btn btn-ghost" data-act="wisNee">Nee, terug</button></div></div>` : ''}
        </section>
      </div>
    </main>`;
  }
};

// ---------- tekenen ----------

function render() {
  cleanups.forEach((f) => f());
  cleanups = [];
  app.innerHTML = screens[ui.screen]();
  app.querySelectorAll('canvas[data-sticker]').forEach((c) => cleanups.push(mountSticker(c, c.dataset.sticker)));
  const heli = app.querySelector('.heli');
  if (heli && ui.heliNaar) {
    const [x, y] = ui.heliNaar;
    heliPlek = ui.heliNaar;
    ui.heliVan = null;
    ui.heliNaar = null;
    requestAnimationFrame(() => requestAnimationFrame(() => { heli.classList.add('vliegt'); heli.style.transform = `translate(${x}px, ${y}px)`; }));
  }
  const focus = app.querySelector('[autofocus]') || app.querySelector('h1');
  if (focus) {
    if (!focus.hasAttribute('tabindex') && focus.tagName === 'H1') focus.setAttribute('tabindex', '-1');
    focus.focus({ preventScroll: true });
  }
}

function go(screen, extra = {}) {
  stopSpeaking();
  ui = { screen, ...extra };
  render();
}

function save() {
  profile.lastUsed = now();
  saveProfile(profile);
}

// ---------- acties ----------

function startRound(vak = eersteVak()) {
  if (E.limitReached(profile, now())) return go('home');
  round = E.newRound(profile, now(), Math.floor(Math.random() * 1e6), vak);
  E.startItem(profile, round, now());
  go('oefenen', { fb: '', wrong: null });
  if (profile.settings.voorlezen) speak(round.item.groot ? round.item.say : round.item.vraag);
}

function kies(val) {
  if (ui.fb === 'goed' || ui.fb === 'uitleg') return;
  const it = round.item;
  const v = val;
  if (it.kaart) {
    ui.heliVan = heliPlek;
    ui.heliNaar = punt(v);
  }
  if (E.isGoed(it, v)) {
    E.record(profile, round, round.attempt === 0 ? 'goed' : 'tweede', now());
    ui.fb = 'goed';
    if (profile.settings.voorlezen) speak(round.attempt === 0 ? 'Goed zo!' : 'Goed zo, met de tweede kans!');
  } else if (round.attempt === 0) {
    round.attempt = 1;
    ui.fb = 'hint';
    ui.wrong = v;
    if (profile.settings.voorlezen) speak((it.kaart ? landing(it, v) + ' ' : 'Bijna. ') + it.hint);
  } else {
    E.record(profile, round, 'fout', now());
    ui.fb = 'uitleg';
    ui.wrong = v;
    if (it.kaart && profile.settings.voorlezen) speak(`${landing(it, v)} Kijk, hier ligt ${toonAntwoord(it, it.answer)}.`);
  }
  save();
  render();
}

function volgende() {
  if (round.i >= E.RONDE - 1) {
    const nieuw = E.finishRound(profile, round, now());
    save();
    return go('klaar', { nieuw });
  }
  round.i += 1;
  E.startItem(profile, round, now());
  go('oefenen', { fb: '', wrong: null });
  if (profile.settings.voorlezen) speak(round.item.groot ? round.item.say : round.item.vraag);
}

function exportJson() {
  return JSON.stringify({ app: 'leer-app', geexporteerd: new Date().toISOString(), profiel: profile }, null, 2);
}

const actions = {
  startpunt: (id) => { ui.startpunt = id; ui.naam = app.querySelector('input[name=naam]')?.value ?? ui.naam; render(); },
  kiesMaatje: (i) => { profile.kind.maatje = Number(i); save(); render(); },
  home: () => go('home'),
  boek: () => go('boek'),
  slot: () => go('slot'),
  ronde: (vak) => startRound(E.VAKKEN[vak] ? vak : round && E.VAKKEN[round.vak] ? round.vak : eersteVak()),
  groep: (g) => { ui.groep = Number(g); ui.naam = app.querySelector('input[name=naam]')?.value ?? ui.naam; render(); },
  zetGroep: (g) => { profile.kind.groep = Number(g); round = null; save(); render(); },
  say: (text) => speak(text),
  kies: (v) => kies(v),
  volgende: () => volgende(),
  stop: () => { E.addTime(profile, round, now()); save(); go('home'); },
  'tot-morgen': () => go('totmorgen'),
  limit: (v) => { profile.settings.limit = Number(v); save(); render(); },
  probeerStem: () => speak('Hoi! Ik lees de opgaven voor. Hoeveel is acht plus vijf?'),
  voorlezen: (v) => { profile.settings.voorlezen = v === '1'; save(); render(); },
  zetStart: (arg) => { const [v, id] = arg.split(':'); profile.vakken[v].pos = E.startPos(v, id); save(); render(); },
  export: () => {
    try {
      const blob = new Blob([exportJson()], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `leer-app-${profile.kind.naam}-${E.dayKey(now())}.json`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      ui.exportNote = 'De kopie is gedownload. Lukt dat niet op dit apparaat, gebruik dan "Kopie naar klembord".';
    } catch (e) {
      ui.exportNote = 'Downloaden lukt hier niet. Gebruik "Kopie naar klembord".';
    }
    render();
  },
  kopieer: async () => {
    try {
      await navigator.clipboard.writeText(exportJson());
      ui.exportNote = 'De kopie staat op het klembord. Plak hem in een notitie of mail aan jezelf.';
    } catch (e) {
      ui.exportNote = 'Kopiëren lukt hier niet.';
    }
    render();
  },
  wisVraag: () => { ui.wisVraag = true; render(); },
  wisNee: () => { ui.wisVraag = false; render(); },
  wis: async () => { await clearProfile(); profile = null; round = null; go('start', { startpunt: 'begin' }); }
};

app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
  const fn = actions[el.dataset.act];
  if (fn) fn(el.dataset.arg, el);
});

app.addEventListener('change', (e) => {
  if (e.target.dataset.field === 'stem' && profile) {
    profile.settings.stem = e.target.value;
    setVoice(e.target.value);
    save();
    return;
  }
  if (e.target.name === 'ok' && ui.screen === 'start') {
    ui.ok = e.target.checked;
    ui.naam = app.querySelector('input[name=naam]').value;
    render();
  }
});

app.addEventListener('input', (e) => {
  if (ui.screen === 'start' && e.target.name === 'naam') ui.naam = e.target.value;
});

app.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  if (form.dataset.form === 'start') {
    if (!ui.ok) return;
    profile = E.newProfile(now(), { naam: form.naam.value, groep: ui.groep || 3, startpunt: ui.startpunt || 'begin' });
    await saveNow(profile);
    askPersistent();
    go('maatje');
  } else if (form.dataset.form === 'naam') {
    profile.kind.naam = form.naam.value.trim().slice(0, 20) || profile.kind.naam;
    save();
    render();
  }
});

// Ouderslot: 3 seconden ingedrukt houden (met vinger, muis of toets).
let holdTimer = null;
function holdStart(el) {
  if (holdTimer) return;
  el.classList.add('holding');
  holdTimer = setTimeout(() => { holdTimer = null; go('ouders'); }, 3000);
}
function holdEnd() {
  clearTimeout(holdTimer);
  holdTimer = null;
  app.querySelectorAll('.holding').forEach((x) => x.classList.remove('holding'));
}
app.addEventListener('pointerdown', (e) => { const el = e.target.closest('[data-hold]'); if (el) { e.preventDefault(); holdStart(el); } });
['pointerup', 'pointercancel'].forEach((t) => app.addEventListener(t, holdEnd, true));
app.addEventListener('pointerleave', (e) => { if (e.target.matches && e.target.matches('[data-hold]')) holdEnd(); }, true);
app.addEventListener('keydown', (e) => {
  const kaartKnop = e.target.closest && e.target.closest('svg [data-act]');
  if (kaartKnop && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); kaartKnop.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
});
app.addEventListener('keydown', (e) => { const el = e.target.closest('[data-hold]'); if (el && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); holdStart(el); } });
app.addEventListener('keyup', (e) => { if (e.target.closest('[data-hold]')) holdEnd(); });
app.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-hold]')) e.preventDefault(); });

// Gaat de app naar de achtergrond tijdens een rondje, dan telt de tijd tot dat moment.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && round && profile && ui.screen === 'oefenen') {
    E.addTime(profile, round, now());
    round.startedAt = now();
    saveNow(profile);
  } else if (!document.hidden && round) {
    round.startedAt = now();
  }
});

// ---------- start ----------

(async function init() {
  profile = E.migrate(await loadProfile());
  if (profile) setVoice(profile.settings.stem);
  loadAudio();
  go(profile ? 'home' : 'start', profile ? {} : { startpunt: 'begin' });
  if ('serviceWorker' in navigator) {
    try { await navigator.serviceWorker.register('./sw.js'); } catch (e) { /* hier geen offline-modus */ }
  }
})();
