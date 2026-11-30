// Vlaggen van Europa, zelf getekend als SVG. Wapens en adelaars zijn vereenvoudigd,
// zodat de vlag klein ook herkenbaar blijft en het bestand licht blijft.

const R = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
const hor = (kleuren, delen = kleuren.map(() => 1)) => {
  const tot = delen.reduce((a, b) => a + b, 0);
  let y = 0;
  return kleuren.map((k, i) => { const h = (20 * delen[i]) / tot; const r = R(0, y.toFixed(2), 30, (h + 0.05).toFixed(2), k); y += h; return r; }).join('');
};
const ver = (kleuren) => kleuren.map((k, i) => R(i * 10, 0, 10.05, 20, k)).join('');

function ster(cx, cy, r, f, draai = -90) {
  const p = [];
  for (let i = 0; i < 10; i++) {
    const a = ((draai + i * 36) * Math.PI) / 180;
    const rr = i % 2 ? r * 0.4 : r;
    p.push(`${(cx + Math.cos(a) * rr).toFixed(2)},${(cy + Math.sin(a) * rr).toFixed(2)}`);
  }
  return `<polygon points="${p.join(' ')}" fill="${f}"/>`;
}

// Noords kruis (viewBox 37 x 28): achtergrond, kruis en eventueel een rand om het kruis.
function noords(bg, kruis, rand) {
  let s = R(0, 0, 37, 28, bg);
  if (rand) s += R(10, 0, 8, 28, rand) + R(0, 10, 37, 8, rand);
  s += R(rand ? 12 : 11, 0, rand ? 4 : 6, 28, kruis) + R(0, rand ? 12 : 11, 37, rand ? 4 : 6, kruis);
  return s;
}

// Vereenvoudigde dubbelkoppige adelaar, rond (15, 10).
function adelaar(kleur, transform = '') {
  const L = [[14, 7], [7, 5], [8, 7], [6.5, 7.5], [8, 9], [6.8, 10], [8.5, 11], [7.5, 12], [13.5, 11]];
  const K = [[14.2, 7], [12.5, 4.6], [11, 4.2], [11.8, 3.6], [13, 3.8], [15, 6.5]];
  const spiegel = (pts) => pts.map(([x, y]) => [30 - x, y]);
  const poly = (pts) => `<polygon points="${pts.map((p) => p.join(',')).join(' ')}"/>`;
  return `<g fill="${kleur}"${transform ? ` transform="${transform}"` : ''}>${poly(L)}${poly(spiegel(L))}${poly(K)}${poly(spiegel(K))}<ellipse cx="15" cy="10" rx="2" ry="3.5"/>${poly([[13.5, 12.5], [12.5, 16], [14, 15], [15, 16.5], [16, 15], [17.5, 16], [16.5, 12.5]])}</g>`;
}

const VLAG = {
  Nederland: () => hor(['#AE1C28', '#FFFFFF', '#21468B']),
  België: () => ver(['#000000', '#FDDA24', '#EF3340']),
  Duitsland: () => hor(['#000000', '#DD0000', '#FFCE00']),
  Frankrijk: () => ver(['#0055A4', '#FFFFFF', '#EF4135']),
  Italië: () => ver(['#009246', '#FFFFFF', '#CE2B37']),
  Ierland: () => ver(['#169B62', '#FFFFFF', '#FF883E']),
  Luxemburg: () => hor(['#EF3340', '#FFFFFF', '#00A3E0']),
  Oostenrijk: () => hor(['#C8102E', '#FFFFFF', '#C8102E']),
  Hongarije: () => hor(['#CE2939', '#FFFFFF', '#477050']),
  Bulgarije: () => hor(['#FFFFFF', '#00966E', '#D62612']),
  Estland: () => hor(['#0072CE', '#000000', '#FFFFFF']),
  Litouwen: () => hor(['#FDB913', '#006A44', '#C1272D']),
  Letland: () => hor(['#9E3039', '#FFFFFF', '#9E3039'], [2, 1, 2]),
  Polen: () => hor(['#FFFFFF', '#DC143C']),
  Oekraïne: () => hor(['#0057B7', '#FFD700']),
  Rusland: () => hor(['#FFFFFF', '#0039A6', '#D52B1E']),
  Roemenië: () => ver(['#002B7F', '#FCD116', '#CE1126']),
  Moldavië: () => ver(['#0046AE', '#FFD200', '#CC092F']) + adelaar('#B07E28', 'translate(8.25 4) scale(0.45)'),
  Denemarken: { vb: '0 0 37 28', svg: () => noords('#C8102E', '#FFFFFF') },
  Zweden: { vb: '0 0 37 28', svg: () => noords('#006AA7', '#FECC00') },
  Noorwegen: { vb: '0 0 37 28', svg: () => noords('#BA0C2F', '#00205B', '#FFFFFF') },
  Finland: { vb: '0 0 37 28', svg: () => noords('#FFFFFF', '#002F6C') },
  IJsland: { vb: '0 0 37 28', svg: () => noords('#02529C', '#DC1E35', '#FFFFFF') },
  Zwitserland: { vb: '0 0 20 20', svg: () => R(0, 0, 20, 20, '#DA291C') + R(8.5, 4, 3, 12, '#FFFFFF') + R(4, 8.5, 12, 3, '#FFFFFF') },
  Griekenland: { vb: '0 0 27 18', svg: () => Array.from({ length: 9 }, (_, i) => R(0, i * 2, 27, 2.05, i % 2 ? '#FFFFFF' : '#0D5EAF')).join('') + R(0, 0, 10, 10, '#0D5EAF') + R(4, 0, 2, 10, '#FFFFFF') + R(0, 4, 10, 2, '#FFFFFF') },
  Tsjechië: () => hor(['#FFFFFF', '#D7141A']) + '<polygon points="0,0 15,10 0,20" fill="#11457E"/>',
  Slowakije: () => hor(['#FFFFFF', '#0B4EA2', '#EE1C25']) + '<path d="M6 4.5h8v6.5q0 4-4 5.5q-4-1.5-4-5.5z" fill="#EE1C25" stroke="#FFFFFF" stroke-width=".7"/>' + R(9.5, 6, 1, 7, '#FFFFFF') + R(8.2, 7.4, 3.6, 0.9, '#FFFFFF') + R(7.6, 9.3, 4.8, 0.9, '#FFFFFF') + '<path d="M6.6 13.2q1.7-2 3.4 0q1.7-2 3.4 0q-1.2 2.2-3.4 3q-2.2-.8-3.4-3z" fill="#0B4EA2"/>',
  Slovenië: () => hor(['#FFFFFF', '#005DA4', '#ED1C24']) + '<path d="M5 3.5h6v4q0 3-3 4q-3-1-3-4z" fill="#005DA4" stroke="#ED1C24" stroke-width=".6"/><polygon points="5.6,9 7,6.6 8,8 9,6.6 10.4,9" fill="#FFFFFF"/><circle cx="6.8" cy="4.6" r=".45" fill="#FFDD00"/><circle cx="8" cy="5.4" r=".45" fill="#FFDD00"/><circle cx="9.2" cy="4.6" r=".45" fill="#FFDD00"/>',
  Kroatië: () => hor(['#FF0000', '#FFFFFF', '#171796']) + R(12, 5, 6, 1.5, '#171796') + Array.from({ length: 25 }, (_, i) => R(12 + (i % 5) * 1.2, 6.5 + Math.floor(i / 5) * 1.2, 1.22, 1.22, (i % 5 + Math.floor(i / 5)) % 2 ? '#FFFFFF' : '#FF0000')).join(''),
  Servië: () => hor(['#C6363C', '#0C4076', '#FFFFFF']) + '<path d="M6.5 5h6v6q0 3.5-3 4.5q-3-1-3-4.5z" fill="#C6363C" stroke="#EDB92E" stroke-width=".5"/>' + adelaar('#FFFFFF', 'translate(5.3 3.6) scale(0.42)'),
  'Bosnië en Herzegovina': { vb: '0 0 40 20', svg: () => R(0, 0, 40, 20, '#002395') + '<polygon points="11,0 31,0 31,20" fill="#FECB00"/>' + Array.from({ length: 8 }, (_, i) => ster(7.6 + i * 2.75, 0.6 + i * 2.75, 1.2, '#FFFFFF')).join('') },
  Montenegro: () => R(0, 0, 30, 20, '#D4AF3A') + R(1, 1, 28, 18, '#C40308') + adelaar('#D4AF3A', 'translate(6 3.5) scale(0.6)'),
  'Noord-Macedonië': () => R(0, 0, 30, 20, '#D20000') + ['15,10 13.6,0 16.4,0', '15,10 13.6,20 16.4,20', '15,10 0,8.6 0,11.4', '15,10 30,8.6 30,11.4', '15,10 0,0 2.6,0 0,1.8', '15,10 30,0 27.4,0 30,1.8', '15,10 0,20 2.6,20 0,18.2', '15,10 30,20 27.4,20 30,18.2'].map((p) => `<polygon points="${p}" fill="#FFE600"/>`).join('') + '<circle cx="15" cy="10" r="3.3" fill="#FFE600"/><circle cx="15" cy="10" r="2.7" fill="#D20000"/><circle cx="15" cy="10" r="2.2" fill="#FFE600"/>',
  Albanië: () => R(0, 0, 30, 20, '#E41E20') + adelaar('#000000'),
  Kosovo: () => R(0, 0, 30, 20, '#244AA5') + '<polygon points="11.5,9 13.5,7 16.5,7.3 18.6,9.2 17.8,12.2 15.2,14 12.6,12.6" fill="#D0A650"/>' + Array.from({ length: 6 }, (_, i) => { const a = ((205 + i * 26) * Math.PI) / 180; return ster(15 + Math.cos(a) * 7.5, 9.8 + Math.sin(a) * 5.6, 0.9, '#FFFFFF'); }).join(''),
  Cyprus: () => R(0, 0, 30, 20, '#FFFFFF') + '<polygon points="7.5,10 11,8.6 15,8.3 18.5,7.2 23,5.2 21,8.2 19.5,9.8 17,11.2 13,11.6 9.8,11.2" fill="#D57800"/><path d="M10.5 14.2q4.5 2.6 9 0" fill="none" stroke="#4E5B31" stroke-width=".7"/>' + [11.6, 13.2, 16.8, 18.4].map((x) => `<ellipse cx="${x}" cy="${x < 15 ? 15.4 : 15.4}" rx="1" ry=".45" fill="#4E5B31"/>`).join(''),
  Malta: () => R(0, 0, 15, 20, '#FFFFFF') + R(15, 0, 15, 20, '#CF142B') + '<path d="M3.6 2.2h1.8v1.8h1.8v1.8h-1.8v1.8h-1.8v-1.8h-1.8v-1.8h1.8z" fill="#CFCFCF" stroke="#CF142B" stroke-width=".3"/>',
  Portugal: () => R(0, 0, 12, 20, '#006600') + R(12, 0, 18, 20, '#FF0000') + '<circle cx="12" cy="10" r="4.3" fill="none" stroke="#FFE900" stroke-width="1.1"/><path d="M10.4 7.6h3.2v3.2q0 1.8-1.6 2.4q-1.6-.6-1.6-2.4z" fill="#FFFFFF" stroke="#FF0000" stroke-width=".55"/><circle cx="12" cy="9.6" r=".7" fill="#003399"/>',
  Spanje: () => hor(['#AA151B', '#F1BF00', '#AA151B'], [1, 2, 1]) + '<path d="M7.2 7.4h3.6v3.4q0 1.8-1.8 2.4q-1.8-.6-1.8-2.4z" fill="#AA151B" stroke="#8A6A00" stroke-width=".3"/>' + R(9, 7.4, 1.8, 2.2, '#F1BF00') + R(7.4, 6.2, 3.2, 1, '#C8A200'),
  Turkije: () => R(0, 0, 30, 20, '#E30A17') + '<circle cx="11" cy="10" r="5" fill="#FFFFFF"/><circle cx="12.25" cy="10" r="4" fill="#E30A17"/>' + ster(17.2, 10, 2.1, '#FFFFFF', 180),
  'Verenigd Koninkrijk': { vb: '0 0 60 30', svg: () => R(0, 0, 60, 30, '#012169') + '<path d="M0 0L60 30M60 0L0 30" stroke="#FFFFFF" stroke-width="6"/><path d="M0 0L60 30M60 0L0 30" stroke="#C8102E" stroke-width="2"/><path d="M30 0v30M0 15h60" stroke="#FFFFFF" stroke-width="10"/><path d="M30 0v30M0 15h60" stroke="#C8102E" stroke-width="6"/>' },
  'Wit-Rusland': () => hor(['#C8313E', '#4AA657'], [2, 1]) + R(0, 0, 3, 20, '#FFFFFF') + Array.from({ length: 7 }, (_, i) => `<polygon points="1.5,${1 + i * 2.8} 2.6,${2.4 + i * 2.8} 1.5,${3.8 + i * 2.8} 0.4,${2.4 + i * 2.8}" fill="#C8313E"/>`).join('')
};

export const VLAG_LANDEN = Object.keys(VLAG);

export function vlagSvg(naam, cls = 'vlag') {
  const v = VLAG[naam];
  if (!v) return '';
  const vb = typeof v === 'function' ? '0 0 30 20' : v.vb;
  const svg = typeof v === 'function' ? v() : v.svg();
  return `<svg class="${cls}" viewBox="${vb}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Vlag van ${naam}">${svg}</svg>`;
}
