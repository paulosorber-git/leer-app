import { esc } from './dom.js';
import { plaatje } from './plaatjes.js';
import * as E from './engine.js';
import { loadProfile, saveProfile, saveNow, clearProfile, askPersistent } from './store.js';
import { speak, canSpeak, stopSpeaking, setVoice, dutchVoices, loadAudio } from './speech.js';
import { mountSticker } from './sticker.js';
import { visualSvg } from './visual.js';
import { PROVINCIES, STEDEN, provNaam, ligging } from './kaart-nl.js';
import { LANDEN, LAND_NAMEN } from './kaart-eu.js';
import { KAARTEN, kaartSvg, koppelZoom, zoomKnop, zoomKnoppen } from './kaart-ui.js';
import { vlagSvg, VLAG_LANDEN } from './vlaggen.js';
import { KLEUREN, burenTekst } from './europa.js';
import { liggingEU } from './kaart-eu.js';
import { tijdWoord } from './rekenen-g5.js';

const VAK_STIJL = {
  r3: { tag: 'tag-blauw', kaart: 'vak-reken' },
  l3: { tag: 'tag-groen', kaart: 'vak-lezen' },
  r5: { tag: 'tag-blauw', kaart: 'vak-reken' },
  s5: { tag: 'tag-oranje', kaart: 'vak-spelling' },
  t5: { tag: 'tag-teal', kaart: 'vak-topo' },
  e5: { tag: 'tag-teal', kaart: 'vak-topo' }
};
const eersteVak = () => E.hoofdvakkenVoor(profile.kind.groep)[0];
// Waar de helikopter nu staat (per kaart); het volgende vluchtje start hier.
const heliPlek = {};
const startPlek = (k) => heliPlek[k] || [KAARTEN[k].w / 2, KAARTEN[k].h / 2];
let heliRichting = 1;
const kaartId = (it) => (it.kaart && it.kaart.id) || 'nl';

// Missies maken de vlieggame spannend, zonder tijdsdruk.
const MISSIES = [
  { naam: 'Postbode', zin: 'Breng de post naar', bezorgd: 'Bezorgd!', klaar: 'brieven bezorgd', goed: 'De post is bezorgd!' },
  { naam: 'Pizzakoerier', zin: 'Bezorg de pizza in', bezorgd: 'Pizza!', klaar: "pizza's bezorgd", goed: 'Pizza bezorgd! Nog warm.' },
  { naam: 'Dierenarts', zin: 'Vlieg de dierenarts naar', bezorgd: 'Geholpen!', klaar: 'dieren geholpen', goed: 'Het dier is geholpen!' },
  { naam: 'Feestvlucht', zin: 'Breng de ballonnen naar', bezorgd: 'Feest!', klaar: 'feestjes gered', goed: 'Het feest kan beginnen!' }
];
const missieVan = (r) => MISSIES[r.seed % MISSIES.length];
// Opgaven die "Vlieg naar ..." vragen, krijgen de zin van de missie.
function missieVraag(it) {
  if (!it.kaart || !round || !/^Vlieg naar/.test(it.vraag)) return null;
  const m = missieVan(round);
  return it.kaart.modus === 'prov' ? `${m.zin} de provincie` : m.zin;
}
const zegOpgave = (it) => { const mv = missieVraag(it); return mv ? `${mv} ${it.groot}.` : it.groot ? it.say : it.vraag; };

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
  if (vak === 'e5') {
    try { const it = E.VAKKEN.e5.mod.fromKey(key); return `${E.VAKKEN.e5.mod.DOELEN.find((d) => d.id === doel).kort}: ${it.answer}`; } catch (e) { return expr; }
  }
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
const toonAntwoord = (it, a) => (it.kaart ? KAARTEN[kaartId(it)].naam(a) : String(a));

// Waar je landde en hoe ver dat van het goede antwoord is.
function landing(it, keuze) {
  const K = KAARTEN[kaartId(it)];
  const goedNaam = toonAntwoord(it, it.answer);
  const doel = it.groot === goedNaam ? goedNaam : it.kaart.modus === 'land' ? 'het goede land' : 'de goede provincie';
  return `Je landde in ${K.naam(keuze)}. Dat is ${it.kaart.modus === 'stad' ? '' : 'ongeveer '}${K.km(keuze, it.answer)} km van ${doel}.`;
}

const FLAM = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6c0 2 1 3 2 3c0-3-1-6 1-9z" fill="#F39C34" stroke="#2E2418" stroke-width="1.6" stroke-linejoin="round"/></svg>';
const PAKJE_IC = '<svg width="22" height="22" viewBox="-11 -10 22 20" aria-hidden="true"><rect x="-9" y="-8" width="18" height="15" rx="2" fill="#D9A55B" stroke="#2E2418" stroke-width="2"/><path d="M-9 -2h18M0 -8v15" stroke="#2E2418" stroke-width="1.6"/></svg>';

// Scorebord van de vlieggame: bezorgd, brandstof en reeks.
const bezorgd = () => round.goed + round.tweede;
const hud = () => `<div class="hud" aria-label="Missie ${esc(missieVan(round).naam)}">
  <span class="hud-item missie-naam">${esc(missieVan(round).naam)}</span>
  <span class="hud-item" aria-label="${bezorgd()} van ${E.RONDE} bezorgd">${PAKJE_IC}<b>${bezorgd()}</b>/${E.RONDE}</span>
  <span class="hud-item tank" title="Brandstof"><span class="tank-label">Brandstof</span><span class="tank-meter"><span style="width:${round.brandstof}%" class="${round.brandstof < 40 ? 'laag' : ''}"></span></span></span>
  ${(round.reeks || 0) >= 2 ? `<span class="hud-item reeks${round.reeks >= 3 ? ' turbo' : ''}">${FLAM}<b>${round.reeks}</b>${round.reeks >= 3 ? ' turbo!' : ''}</span>` : ''}
</div>`;

function spelKaart(it, klaar) {
  const k = kaartId(it);
  const K = KAARTEN[k];
  const modus = it.kaart.modus;
  const o = { kaart: k, zoom: true, wolken: true, klik: klaar ? null : modus === 'stad' ? null : 'gebied', richting: heliRichting, turbo: (round.reeks || 0) >= 3 };
  if (modus === 'stad') {
    o.steden = it.kaart.steden.map((n) => ({ id: n, xy: STEDEN[n].xy, klik: !klaar, cls: klaar && n === it.answer ? 'goed' : n === ui.wrong ? 'mis' : '', label: klaar && (n === it.answer || n === ui.wrong) ? n : '' }));
  } else {
    o.goed = klaar ? it.answer : null;
    o.mis = ui.wrong;
    o.labels = klaar ? (k === 'nl' ? Object.keys(K.gebieden) : [it.answer, ui.wrong].filter(Boolean)) : [];
  }
  if (it.expr.startsWith('hp:')) { const hp = it.expr.slice(3); o.vast = { xy: STEDEN[hp].xy, label: hp }; }
  const v = ui.vlucht;
  o.heli = v && !v.gedaan ? v.van : startPlek(k);
  if (v) { o.spoor = [v.van, v.naar]; o.effect = { soort: v.goed ? 'goed' : 'mis', xy: v.naar, tekst: missieVan(round).bezorgd }; }
  return `<div class="kaart-wrap" style="--ar: ${K.w} / ${K.h}">${kaartSvg(o)}${zoomKnoppen(k)}</div>`;
}

// ---------- ontdekken ----------
const TABS = [['prov', 'Provincies'], ['stad', 'Steden'], ['land', 'Landen'], ['vlag', 'Vlaggen']];
const TOTAAL = { prov: Object.keys(PROVINCIES).length, stad: Object.keys(STEDEN).length, land: LAND_NAMEN.length, vlag: VLAG_LANDEN.length };
const hoofdstadVanProv = (id) => Object.values(STEDEN).find((s) => s.prov === id && s.hoofd).naam;

function ontdekTekst(tab, id) {
  if (tab === 'prov') return `${provNaam(id)}. De hoofdstad is ${hoofdstadVanProv(id)}.`;
  if (tab === 'stad') { const st = STEDEN[id]; return st.hoofd ? `${id} is de hoofdstad van ${provNaam(st.prov)}.` : `${id} ligt in ${provNaam(st.prov)}.`; }
  return `${id}. De hoofdstad is ${LANDEN[id].hoofdstad}.`;
}

function ontdekInfo(tab, id) {
  if (!id) {
    const uitleg = { prov: 'Tik op een provincie.', stad: 'Tik op een stip.', land: 'Tik op een land. Kleine landen hebben een rondje.', vlag: 'Tik op een vlag.' }[tab];
    return `<h2>${uitleg}</h2><p>Je hoort hoe het heet en je ziet wat erbij hoort. Er zijn geen vragen, je kunt rustig kijken.</p><p class="muted">Tip: zet de namen uit en kijk of je ze zelf weet.</p>${tab !== 'vlag' ? '<p class="muted">Met twee vingers of de knop + kun je inzoomen.</p>' : ''}`;
  }
  const zeg = speakBtn(ontdekTekst(tab, id));
  if (tab === 'prov') {
    const steden = Object.values(STEDEN).filter((s) => s.prov === id && !s.hoofd).map((s) => s.naam);
    return `<div class="row gap-s"><h2 class="info-titel">${esc(provNaam(id))}</h2>${zeg}</div>
      <p>Hoofdstad: <b>${esc(hoofdstadVanProv(id))}</b></p><p>Ligt in ${esc(ligging(PROVINCIES[id].c))}.</p>
      ${steden.length ? `<p>Andere grote steden: ${esc(steden.join(', '))}</p>` : ''}`;
  }
  if (tab === 'stad') {
    const st = STEDEN[id];
    return `<div class="row gap-s"><h2 class="info-titel">${esc(id)}</h2>${zeg}</div>
      <p>Provincie: <b>${esc(provNaam(st.prov))}</b></p>${st.hoofd ? `<p>${esc(id)} is de <b>hoofdstad</b> van ${esc(provNaam(st.prov))}.</p>` : ''}`;
  }
  const l = LANDEN[id];
  return `<div class="info-vlag">${vlagSvg(id)}</div><div class="row gap-s"><h2 class="info-titel">${esc(id)}</h2>${zeg}</div>
    <p>Hoofdstad: <b>${esc(l.hoofdstad)}</b></p><p>De vlag: ${esc(KLEUREN[id])}.</p><p>${esc(burenTekst(id))}</p>
    ${tab === 'vlag' ? `<div class="info-mini">${kaartSvg({ kaart: 'eu', mini: true, gekozen: id })}</div>` : `<p class="muted">Ligt in ${esc(liggingEU(l.c))}.</p>`}`;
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
          ${op ? `<section class="card pauze"><h2>Je oefentijd voor vandaag is op</h2><p>Morgen kun je weer oefenen. Je eiland en je stickers blijven bewaard.</p></section>` : E.hoofdvakkenVoor(profile.kind.groep).map((v) => E.VAKKEN[v].kaart ? `
          <button class="vak ${VAK_STIJL[v].kaart}" data-act="topo">
            <span class="tag ${VAK_STIJL[v].tag}">${E.VAKKEN[v].naam}</span>
            <span class="vak-titel">Vliegmissies en ontdekken</span>
            <span class="vak-sub">Nederland, Europa en vlaggen</span>
          </button>` : `
          <button class="vak ${VAK_STIJL[v].kaart}" data-act="ronde" data-arg="${v}">
            <span class="tag ${VAK_STIJL[v].tag}">${E.VAKKEN[v].naam}</span>
            <span class="vak-titel">${esc(E.huidigDoel(profile, v).naam)}</span>
            <span class="vak-sub">5 opgaven</span>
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
    const mv = missieVraag(it);
    const fbText = {
      '': it.optieVlag ? 'Tik op de goede vlag.' : 'Kies het goede antwoord.',
      goed: round.attempt === 0 ? 'Goed zo! Meteen goed.' : 'Goed zo! Het lukte met de tweede kans.',
      hint: `Bijna. ${it.hint} Probeer het nog een keer.`,
      uitleg: `Het goede antwoord is ${toonAntwoord(it, it.answer)}. Deze komt later nog een keer terug.`
    }[ui.fb || ''];
    const kaartFb = it.kaart && ui.wrong != null && ui.fb !== 'goed' ? landing(it, ui.wrong) + ' ' : '';
    const m = it.kaart ? missieVan(round) : null;
    const fbTekst = it.kaart ? ({
      '': it.kaart.modus === 'stad' ? 'Tik op de goede stip op de kaart.' : it.kaart.modus === 'land' ? 'Tik op het land op de kaart.' : 'Tik op de provincie op de kaart.',
      goed: `${m.goed} ${round.attempt === 0 ? 'Meteen goed geland.' : 'Goed geland met de tweede kans.'}${round.reeks >= 3 ? ' Turbo!' : ''}`,
      hint: `${kaartFb}${it.hint} Probeer het nog een keer.`,
      uitleg: `${kaartFb}Kijk, hier ligt ${toonAntwoord(it, it.answer)}. Deze komt later nog een keer terug.`
    }[ui.fb || '']) : fbText;
    return `
    <main class="page oefen${it.kaart ? ' oefen-kaart' : ''}">
      <header class="bar">
        <span class="tag ${VAK_STIJL[round.vak].tag}">${E.VAKKEN[round.vak].naam}</span>
        ${it.kaart ? hud() : `<span class="muted">${esc(E.VAKKEN[round.vak].mod.DOELEN.find((d) => d.id === it.doel).kort)}${it.isReview ? ' · herhaling' : ''}</span>
        <ol class="dots" aria-label="Opgave ${round.i + 1} van ${E.RONDE}">${Array.from({ length: E.RONDE }, (_, i) => `<li class="${i < round.i ? 'done' : i === round.i ? 'now' : ''}"></li>`).join('')}</ol>`}
        <button class="btn btn-ghost small" data-act="stop"><span class="lang">Stoppen mag altijd</span><span class="kort">Stoppen</span></button>
      </header>
      <section class="card opgave${it.kaart ? ' met-kaart' : ''}">
        ${it.kaart ? `<div class="row gap-m missie-kop">${it.vlag ? `<div class="vlag-klein">${vlagSvg(it.vlag)}</div>` : ''}<h1 class="vraag">${esc(mv || it.vraag)}${it.groot ? ` <span class="doelnaam">${esc(it.groot)}</span>` : ''}</h1>${speakBtn(zegOpgave(it))}</div>` : `
        <div class="row gap-m"><h1 class="vraag">${esc(mv || it.vraag)}</h1>${speakBtn(zegOpgave(it))}</div>`}
        ${it.beeld || (it.beeldNaHint && (ui.fb === 'hint' || klaar)) ? `<div class="beeld">${plaatje(it.beeld || it.beeldNaHint)}</div>` : ''}
        ${it.vlag && !it.kaart ? `<div class="vlag-groot">${vlagSvg(it.vlag)}</div>` : ''}
        ${it.groot && !it.kaart ? `<p class="groot${it.zin ? ' zin' : it.klein ? ' woord' : ''}">${esc(it.groot)}</p>` : ''}
        ${hulp && it.visual ? `<div class="hulp">${visualSvg(it.visual)}</div>` : ''}
        ${it.kaart ? spelKaart(it, klaar) : ''}
        ${it.kaart ? '' : `<div class="opties${it.optieVlag ? ' vlaggen' : typeof it.answer === 'string' ? ' woorden' : ''}">${it.options.map((o) => {
          let cls = '';
          if (klaar && E.isGoed(it, o)) cls = 'goed';
          else if (String(o) === String(ui.wrong) && ui.fb !== 'goed') cls = 'mis';
          const inhoud = it.optieVlag ? `${vlagSvg(o)}${klaar ? `<span class="vlag-naam">${esc(o)}</span>` : ''}` : esc(o);
          return `<button class="optie ${cls}" data-act="kies" data-arg="${esc(o)}" ${it.optieVlag ? `aria-label="Vlag ${it.options.indexOf(o) + 1}"` : ''} ${klaar ? 'aria-disabled="true"' : ''}>${inhoud}</button>`;
        }).join('')}</div>`}
      </section>
      <div class="feedback" aria-live="polite">
        ${maatje(profile.kind.maatje, 88, ui.fb === 'goed')}
        <p class="bubbel bubbel-${ui.fb || 'leeg'}">${esc(fbTekst)}</p>
        ${klaar ? `<button class="btn btn-primary" data-act="volgende" autofocus>${round.i >= E.RONDE - 1 ? (it.kaart ? 'Missie afronden' : 'Ronde afmaken') : it.kaart ? 'Volgende vlucht' : 'Volgende'}</button>` : ''}
      </div>
    </main>`;
  },

  topo: () => {
    const op = E.limitReached(profile, now());
    const missie = (v, k, titel) => `
      <button class="vak missie-kaart" data-act="ronde" data-arg="${v}">
        <span class="missie-plaatje">${kaartSvg({ kaart: k, mini: true })}</span>
        <span class="tag tag-teal">Vliegmissie</span>
        <span class="vak-titel">${titel}</span>
        <span class="vak-sub">${esc(E.huidigDoel(profile, v).naam)}</span>
      </button>`;
    return `
    <main class="page">
      <header class="bar">
        <h1 class="tag tag-teal">Topografie</h1>
        <button class="btn btn-ghost small push" data-act="home">Terug naar mijn eiland</button>
      </header>
      ${op ? '<section class="card pauze"><h2>Je oefentijd voor vandaag is op</h2><p>Morgen kun je weer vliegen en ontdekken.</p></section>' : `
      <div class="topo-grid">
        ${missie('t5', 'nl', 'Nederland')}
        ${missie('e5', 'eu', 'Europa')}
        <button class="vak vak-ontdek" data-act="ontdek">
          <span class="ontdek-plaatje">${['Nederland', 'Frankrijk', 'Italië', 'Zweden'].map((n) => vlagSvg(n)).join('')}</span>
          <span class="tag tag-geel">Ontdekken</span>
          <span class="vak-titel">Rustig kijken en leren</span>
          <span class="vak-sub">Provincies, steden, landen en vlaggen. Zonder vragen.</span>
        </button>
      </div>`}
    </main>`;
  },

  ontdek: () => {
    const tab = ui.tab || 'prov';
    const namen = ui.namen !== false;
    const gezien = (profile.ontdekt && profile.ontdekt[tab]) || [];
    let links;
    if (tab === 'vlag') {
      links = `<div class="vlag-raster">${VLAG_LANDEN.map((n) => `<button class="vlag-kaart${ui.gekozen === n ? ' on' : ''}${gezien.includes(n) ? ' gezien' : ''}" data-act="ontdekKies" data-arg="${esc(n)}" aria-label="${namen ? esc(n) : 'Vlag'}">${vlagSvg(n)}<span>${namen ? esc(n) : '?'}</span></button>`).join('')}</div>`;
    } else {
      const k = tab === 'land' ? 'eu' : 'nl';
      const o = { kaart: k, zoom: true, act: 'ontdekKies', gekozen: ui.gekozen };
      if (tab === 'stad') o.steden = Object.values(STEDEN).map((st) => ({ id: st.naam, xy: st.xy, klik: true, cls: st.naam === ui.gekozen ? 'goed' : st.hoofd ? 'hoofd' : '', label: namen || st.naam === ui.gekozen ? st.naam : '' }));
      else { o.klik = 'gebied'; o.labels = namen ? Object.keys(KAARTEN[k].gebieden) : ui.gekozen ? [ui.gekozen] : []; }
      links = `<div class="kaart-wrap ontdek-kaart" style="--ar: ${KAARTEN[k].w} / ${KAARTEN[k].h}">${kaartSvg(o)}${zoomKnoppen(k)}</div>`;
    }
    return `
    <main class="page ontdek">
      <header class="bar">
        <h1 class="tag tag-geel">Ontdekken</h1>
        <div class="chips" role="tablist">${TABS.map(([id, naam]) => `<button class="chip${tab === id ? ' on' : ''}" role="tab" aria-selected="${tab === id}" data-act="ontdekTab" data-arg="${id}">${naam}</button>`).join('')}</div>
        <button class="chip${namen ? ' on' : ''}" aria-pressed="${namen}" data-act="namen">Namen ${namen ? 'aan' : 'uit'}</button>
        <button class="btn btn-ghost small push" data-act="topo">Terug</button>
      </header>
      <div class="ontdek-grid${tab === 'vlag' ? ' met-vlaggen' : ''}">
        ${links}
        <aside class="card ontdek-info" aria-live="polite">${ontdekInfo(tab, ui.gekozen)}<p class="muted ontdek-teller">Bekeken: ${gezien.length} van ${TOTAAL[tab]}</p></aside>
      </div>
    </main>`;
  },

  klaar: () => {
    const op = E.limitReached(profile, now());
    return `
    <main class="center row-wrap gap-xl">
      <div class="col gap-m klaar-tekst">
        <h1 class="tag tag-geel">${E.VAKKEN[round.vak].kaart ? 'Missie geslaagd!' : 'Rondje klaar!'}</h1>
        ${E.VAKKEN[round.vak].kaart ? `<section class="card rapport"><span class="stempel">${esc(missieVan(round).naam)}</span>
          <p><b>${bezorgd()}</b> ${esc(missieVan(round).klaar)}</p>
          <p><b>${Math.round(round.km)} km</b> gevlogen</p>
          <p>Brandstof over: <b>${round.brandstof}%</b>${round.brandstof >= 90 ? ' · zuinig gevlogen!' : ''}</p>
          ${round.besteReeks >= 3 ? `<p>Langste reeks: <b>${round.besteReeks}</b> op rij</p>` : ''}
        </section>` : ''}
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
        <div class="slot"><div class="leeg-slot later"><span>?</span><p>Komt later: wereldreiziger</p></div></div>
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
  cleanups.push(koppelZoom(app));
  const heli = app.querySelector('.heli');
  const v = ui.vlucht;
  if (heli && v && !v.gedaan) {
    v.gedaan = true;
    heliPlek[v.kaart] = v.naar;
    requestAnimationFrame(() => requestAnimationFrame(() => { heli.classList.add('vliegt'); heli.style.transform = `translate(${v.naar[0]}px, ${v.naar[1]}px)`; }));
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
  if (E.VAKKEN[vak].kaart) Object.assign(round, { brandstof: 100, reeks: 0, besteReeks: 0, km: 0 });
  go('oefenen', { fb: '', wrong: null });
  if (profile.settings.voorlezen) speak(zegOpgave(round.item));
}

function kies(val) {
  if (ui.fb === 'goed' || ui.fb === 'uitleg') return;
  const it = round.item;
  const v = val;
  if (it.kaart) {
    const k = kaartId(it);
    const van = startPlek(k), naar = KAARTEN[k].punt(v);
    if (Math.abs(naar[0] - van[0]) > 2) heliRichting = naar[0] > van[0] ? -1 : 1;
    ui.vlucht = { kaart: k, van, naar, goed: E.isGoed(it, v) };
    round.km += Math.hypot(naar[0] - van[0], naar[1] - van[1]) * KAARTEN[k].kmPerPx;
    if (E.isGoed(it, v)) {
      round.reeks = round.attempt === 0 ? round.reeks + 1 : 0;
      round.besteReeks = Math.max(round.besteReeks, round.reeks);
      round.brandstof = Math.min(100, round.brandstof + 5);
    } else {
      round.reeks = 0;
      round.brandstof = Math.max(10, round.brandstof - 15);
    }
  }
  if (E.isGoed(it, v)) {
    E.record(profile, round, round.attempt === 0 ? 'goed' : 'tweede', now());
    ui.fb = 'goed';
    if (profile.settings.voorlezen) speak(it.kaart ? `${missieVan(round).goed}${round.reeks >= 3 ? ' Turbo!' : ''}` : round.attempt === 0 ? 'Goed zo!' : 'Goed zo, met de tweede kans!');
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
  if (profile.settings.voorlezen) speak(zegOpgave(round.item));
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
  stop: () => { E.addTime(profile, round, now()); save(); go(E.VAKKEN[round.vak].kaart ? 'topo' : 'home'); },
  topo: () => go('topo'),
  ontdek: () => go('ontdek', { tab: 'prov', namen: true }),
  ontdekTab: (tab) => go('ontdek', { tab, namen: ui.namen }),
  namen: () => { ui.namen = ui.namen === false; render(); },
  zoom: (arg) => { const [k, wat] = arg.split(':'); zoomKnop(app, k, wat); },
  ontdekKies: (id) => {
    const tab = ui.tab || 'prov';
    ui.gekozen = id;
    profile.ontdekt = profile.ontdekt || {};
    const lijst = (profile.ontdekt[tab] = profile.ontdekt[tab] || []);
    if (!lijst.includes(id)) { lijst.push(id); save(); }
    render();
    if (canSpeak() && profile.settings.voorlezen !== false) speak(ontdekTekst(tab, id));
  },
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
