// Tekenen van de kaarten (Nederland en Europa): vlieggame en ontdekken.
// Met inzoomen en schuiven: knijpen, slepen, scrollwiel of de knoppen + en −.
import { esc } from './dom.js';
import { KAART_W, KAART_H, PROVINCIES, STEDEN, provNaam, kmTussen, KM_PER_PX } from './kaart-nl.js';
import { EU_W, EU_H, LANDEN, ACHTERGROND, RAND } from './kaart-eu.js';
import { kmTussenLanden } from './europa.js';

const afstandPx = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);

export const KAARTEN = {
  nl: {
    w: KAART_W, h: KAART_H, gebieden: PROVINCIES, naam: provNaam, label: 'Kaart van Nederland', kmPerPx: KM_PER_PX,
    punt: (id) => (PROVINCIES[id] ? PROVINCIES[id].c : STEDEN[id] ? STEDEN[id].xy : null),
    km: (a, b) => (STEDEN[a] && STEDEN[b] ? kmTussen(STEDEN[a], STEDEN[b]) : Math.round(afstandPx(KAARTEN.nl.punt(a), KAARTEN.nl.punt(b)) * KM_PER_PX))
  },
  eu: {
    w: EU_W, h: EU_H, gebieden: LANDEN, naam: (n) => n, label: 'Kaart van Europa', achtergrond: ACHTERGROND, rand: RAND, werelddelen: [['Azië', 585, 150], ['Afrika', 120, 547]], kmPerPx: 6371 / 849.1,
    punt: (id) => (LANDEN[id] ? LANDEN[id].c : null),
    km: (a, b) => kmTussenLanden(a, b)
  }
};

// ---------- zoom ----------
const zoom = {};
export const viewBoxVan = (k) => zoom[k] || [0, 0, KAARTEN[k].w, KAARTEN[k].h];
export const isIngezoomd = (k) => !!zoom[k];

function zet(k, x, y, w) {
  const K = KAARTEN[k];
  w = Math.min(K.w, Math.max(K.w / 6, w));
  const h = (w * K.h) / K.w;
  x = Math.min(Math.max(x, 0), K.w - w);
  y = Math.min(Math.max(y, 0), K.h - h);
  if (w >= K.w - 0.5) delete zoom[k];
  else zoom[k] = [x, y, w, h];
}
export function zoomStap(k, factor, cx, cy) {
  const [x, y, w, h] = viewBoxVan(k);
  if (cx == null) { cx = x + w / 2; cy = y + h / 2; }
  const nw = Math.min(KAARTEN[k].w, Math.max(KAARTEN[k].w / 6, w * factor));
  const f = nw / w;
  zet(k, cx - (cx - x) * f, cy - (cy - y) * f, nw);
}
export const zoomReset = (k) => { delete zoom[k]; };
export function zoomNaar(k, xy, breedte) {
  const K = KAARTEN[k];
  const w = Math.min(K.w, breedte);
  zet(k, xy[0] - w / 2, xy[1] - (w * K.h) / K.w / 2, w);
}
const pasToe = (svg) => { const k = svg.dataset.kaart; svg.setAttribute('viewBox', viewBoxVan(k).join(' ')); svg.classList.toggle('ingezoomd', isIngezoomd(k)); };

function naarKaart(svg, cx, cy) {
  const m = svg.getScreenCTM();
  if (!m) return null;
  const p = new DOMPoint(cx, cy).matrixTransform(m.inverse());
  return [p.x, p.y];
}

// Koppel knijpen, slepen en scrollen aan alle kaarten in root. Geeft een opruimfunctie terug.
export function koppelZoom(root) {
  const weg = [];
  root.querySelectorAll('svg[data-kaart][data-zoom]').forEach((svg) => {
    const k = svg.dataset.kaart;
    const ptrs = new Map();
    let gesleept = false, start = null, pinch = null;
    const down = (e) => {
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 1) { gesleept = false; start = { p: [e.clientX, e.clientY], vb: viewBoxVan(k) }; }
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: afstandPx(a, b), vb: viewBoxVan(k) }; }
    };
    const move = (e) => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 2 && pinch) {
        const [a, b] = [...ptrs.values()];
        const mid = naarKaart(svg, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        const f = pinch.d / Math.max(20, afstandPx(a, b));
        zoom[k] = pinch.vb.slice(); if (pinch.vb[2] >= KAARTEN[k].w) delete zoom[k];
        zoomStap(k, f, mid && mid[0], mid && mid[1]);
        gesleept = true; pasToe(svg); e.preventDefault();
        return;
      }
      if (ptrs.size === 1 && start && isIngezoomd(k)) {
        const dx = e.clientX - start.p[0], dy = e.clientY - start.p[1];
        if (!gesleept && Math.hypot(dx, dy) < 8) return;
        gesleept = true;
        const r = svg.getBoundingClientRect();
        const [x, y, w] = start.vb;
        const schaal = Math.max(w / r.width, start.vb[3] / r.height);
        zet(k, x - dx * schaal, y - dy * schaal, w);
        pasToe(svg); e.preventDefault();
      }
    };
    const up = (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (!ptrs.size) start = null; };
    const wiel = (e) => { e.preventDefault(); const p = naarKaart(svg, e.clientX, e.clientY); zoomStap(k, e.deltaY > 0 ? 1.15 : 0.87, p && p[0], p && p[1]); pasToe(svg); };
    const klik = (e) => { if (gesleept) { e.stopPropagation(); e.preventDefault(); gesleept = false; } };
    svg.addEventListener('pointerdown', down);
    svg.addEventListener('pointermove', move);
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => svg.addEventListener(t, up));
    svg.addEventListener('wheel', wiel, { passive: false });
    svg.addEventListener('click', klik, true);
    weg.push(() => { svg.removeEventListener('wheel', wiel); });
  });
  return () => weg.forEach((f) => f());
}
export function zoomKnop(root, k, wat) {
  if (wat === 'in') zoomStap(k, 0.6);
  else if (wat === 'uit') zoomStap(k, 1.6);
  else zoomReset(k);
  root.querySelectorAll(`svg[data-kaart="${k}"][data-zoom]`).forEach(pasToe);
}
export const zoomKnoppen = (k) => `<div class="zoom-knoppen"><button class="zk" data-act="zoom" data-arg="${k}:in" aria-label="Inzoomen">+</button><button class="zk" data-act="zoom" data-arg="${k}:uit" aria-label="Uitzoomen">−</button><button class="zk zk-reset" data-act="zoom" data-arg="${k}:reset" aria-label="Hele kaart">⤢</button></div>`;

// ---------- tekenen ----------
const HELI_ART = '<g class="heli-kantel"><ellipse cx="0" cy="0" rx="17" ry="11" fill="#E8574A" stroke="#2E2418" stroke-width="3"/><path d="M15 -2 L36 -6 L36 2 L15 4 Z" fill="#E8574A" stroke="#2E2418" stroke-width="2.5" stroke-linejoin="round"/><path d="M33 -9 l6 -2 l-1 10 l-5 -1z" fill="#FFD45C" stroke="#2E2418" stroke-width="2"/><ellipse cx="-6" cy="-2" rx="7" ry="5" fill="#BFE3F5" stroke="#2E2418" stroke-width="2"/><line x1="-12" y1="14" x2="12" y2="14" stroke="#2E2418" stroke-width="3" stroke-linecap="round"/><line x1="-7" y1="10" x2="-7" y2="14" stroke="#2E2418" stroke-width="2.5"/><line x1="7" y1="10" x2="7" y2="14" stroke="#2E2418" stroke-width="2.5"/><line x1="0" y1="-11" x2="0" y2="-16" stroke="#2E2418" stroke-width="3"/><g class="rotor"><line x1="-26" y1="-17" x2="26" y2="-17" stroke="#2E2418" stroke-width="4" stroke-linecap="round"/></g><g class="turbo-lijnen"><line x1="40" y1="-4" x2="56" y2="-4"/><line x1="38" y1="4" x2="50" y2="4"/><line x1="42" y1="10" x2="54" y2="10"/></g></g>';

const WOLK = '<path d="M0 0q2-10 12-8q6-9 17-3q10-3 12 6q8 2 5 9h-48q-6-2 2-4z"/>';

function wolken(K) {
  const w = K.w;
  const rij = [[0.1, 0.12, 1.1, 0], [0.55, 0.32, 0.8, -14], [0.25, 0.62, 1.3, -28], [0.8, 0.82, 0.9, -40]];
  return `<g class="wolken" aria-hidden="true">${rij.map(([fx, fy, s, d], i) => `<g class="wolk-baan" style="animation-delay:${d}s;animation-duration:${60 + i * 9}s"><g transform="translate(${Math.round(fx * w)} ${Math.round(fy * K.h)}) scale(${s * (K.w / 600)})">${WOLK}</g></g>`).join('')}</g>`;
}

function confetti(xy) {
  const kleuren = ['#FFD45C', '#E8574A', '#3D7CC9', '#3E7A3A', '#E9A0C9'];
  return `<g class="confetti" transform="translate(${xy[0]} ${xy[1]})">${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<rect x="-2" y="-3" width="4" height="6" fill="${kleuren[i % 5]}" style="--dx:${(Math.cos(a) * 34).toFixed(1)}px;--dy:${(Math.sin(a) * 34 - 10).toFixed(1)}px;--r:${i * 47}deg"/>`; }).join('')}</g>`;
}

const PAKJE = '<g class="pakje-icoon"><rect x="-9" y="-8" width="18" height="15" rx="2" fill="#D9A55B" stroke="#2E2418" stroke-width="2"/><path d="M-9 -2h18M0 -8v15" stroke="#2E2418" stroke-width="1.6"/></g>';

// o: { kaart, klik:'gebied'|'stad'|null, goed, mis, gekozen, labels:[ids], steden:[{id,xy,label,cls,klik}], vast:{xy,label},
//      heli:[x,y], wolken, effect:{soort,xy,tekst}, zoom, mini }
export function kaartSvg(o) {
  const K = KAARTEN[o.kaart];
  const vb = o.mini ? [0, 0, K.w, K.h] : viewBoxVan(o.kaart);
  const gid = `golf-${o.kaart}${o.mini ? '-m' : ''}`;
  let s = `<svg class="kaart-svg kaart-${o.kaart}${o.mini ? ' mini' : ''}${!o.mini && isIngezoomd(o.kaart) ? ' ingezoomd' : ''}" data-kaart="${o.kaart}"${o.zoom ? ' data-zoom="1"' : ''} viewBox="${vb.join(' ')}" role="group" aria-label="${K.label}">`;
  s += `<defs><pattern id="${gid}" width="28" height="14" patternUnits="userSpaceOnUse"><path d="M0 9q7-5 14 0t14 0" fill="none" stroke="#A3D2EC" stroke-width="1.4"/></pattern></defs>`;
  s += `<rect class="zee" x="-300" y="-300" width="${K.w + 600}" height="${K.h + 600}"/><rect x="-300" y="-300" width="${K.w + 600}" height="${K.h + 600}" fill="url(#${gid})"/>`;
  if (K.rand) s += `<path class="buurland rand" d="${K.rand}"/>`;
  if (K.achtergrond) s += `<path class="buurland" d="${K.achtergrond}"/>`;
  if (K.werelddelen && !o.mini) s += K.werelddelen.map(([n, x, y]) => `<text class="werelddeel" x="${x}" y="${y}" text-anchor="middle">${n}</text>`).join('');
  const klikGebied = o.klik === 'gebied';
  Object.entries(K.gebieden).forEach(([id, g], i) => {
    let cls = `gebied k${i % 6}`;
    if (id === o.goed) cls += ' goed';
    else if (id === o.mis) cls += ' mis';
    if (id === o.gekozen) cls += ' gekozen';
    const attrs = klikGebied ? ` data-act="${o.act || 'kies'}" data-arg="${esc(id)}" role="button" tabindex="0" aria-label="${esc(K.naam(id))}"` : '';
    s += `<path class="${cls}${klikGebied ? ' klik' : ''}" d="${g.d}"${attrs}/>`;
  });
  // Heel kleine landen: een rondje om op te tikken.
  if (klikGebied) {
    for (const [id, g] of Object.entries(K.gebieden)) {
      if (!g.klein) continue;
      const cls = id === o.goed ? ' goed' : id === o.mis ? ' mis' : id === o.gekozen ? ' gekozen' : '';
      s += `<circle class="tik-klein${cls}" cx="${g.c[0]}" cy="${g.c[1]}" r="7" data-act="${o.act || 'kies'}" data-arg="${esc(id)}" aria-hidden="true"/>`;
    }
  }
  if (o.labels && o.labels.length) {
    for (const id of o.labels) {
      const g = K.gebieden[id];
      if (!g) continue;
      const sterk = id === o.goed || id === o.gekozen;
      s += `<text class="gebied-naam${sterk ? ' sterk' : ''}${o.kaart === 'eu' ? ' klein' : ''}" x="${g.c[0]}" y="${g.c[1] + (g.klein ? -9 : 0)}" text-anchor="middle">${esc(K.naam(id))}</text>`;
    }
  }
  for (const st of o.steden || []) {
    const [x, y] = st.xy;
    const klik = st.klik ? ` data-act="${o.act || 'kies'}" data-arg="${esc(st.id)}" role="button" tabindex="0" aria-label="${esc(st.id)}"` : '';
    s += `<g class="stad${st.klik ? ' klik' : ''}"${klik}><circle class="raak" cx="${x}" cy="${y}" r="${o.kaart === 'eu' ? 12 : 22}"/><circle class="stip ${st.cls || ''}" cx="${x}" cy="${y}" r="${st.cls && st.cls.includes('goed') ? 10 : 7.5}"/></g>`;
    if (st.label) s += `<text class="stad-naam${st.cls && st.cls.includes('goed') ? ' sterk' : ''}" x="${x + 12}" y="${y + 6}">${esc(st.label)}</text>`;
  }
  if (o.vast) s += `<circle class="stip vast" cx="${o.vast.xy[0]}" cy="${o.vast.xy[1]}" r="9"/><text class="stad-naam sterk" x="${o.vast.xy[0] + 13}" y="${o.vast.xy[1] + 6}">${esc(o.vast.label)}</text>`;
  if (o.spoor) s += `<path class="spoor" d="M${o.spoor[0].join(' ')} Q${(o.spoor[0][0] + o.spoor[1][0]) / 2} ${Math.min(o.spoor[0][1], o.spoor[1][1]) - 40} ${o.spoor[1].join(' ')}" pathLength="1"/>`;
  if (o.effect) {
    const [x, y] = o.effect.xy;
    s += `<circle class="landring ${o.effect.soort}" cx="${x}" cy="${y}" r="14"/>`;
    if (o.effect.soort === 'goed') s += confetti(o.effect.xy) + `<g class="bezorgd" transform="translate(${x} ${y - 46})"><g class="bezorgd-in">${PAKJE}<text x="14" y="5">${esc(o.effect.tekst || 'Bezorgd!')}</text></g></g>`;
    else s += `<g class="plof" transform="translate(${x} ${y})"><circle r="9"/><circle cx="10" cy="-4" r="6"/><circle cx="-9" cy="-5" r="6"/></g>`;
  }
  if (o.wolken) s += wolken(K);
  if (o.heli) {
    const schaal = o.kaart === 'eu' ? 0.75 : 1.35;
    s += `<g class="heli${o.turbo ? ' turbo' : ''}" style="transform: translate(${o.heli[0]}px, ${o.heli[1]}px); --richting: ${o.richting || 1}"><ellipse class="heli-schaduw" cx="0" cy="4" rx="${14 * schaal}" ry="${4 * schaal}"/><g transform="translate(0 ${-26 * schaal / 1.35}) scale(${schaal})">${HELI_ART}</g></g>`;
  }
  return s + '</svg>';
}
