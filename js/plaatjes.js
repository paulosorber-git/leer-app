// Eigen plaatjes in de papierstijl: eenvoudige vormen, dikke inktlijn.
const I = '#2E2418';
const s = (body, label) => `<svg class="plaatje" viewBox="0 0 120 120" width="150" height="150" role="img" aria-label="${label}" fill="none" stroke="${I}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;

const P = {
  maan: '<path d="M78 18 A44 44 0 1 0 78 102 A34 34 0 1 1 78 18 Z" fill="#FFD45C"/>',
  zon: '<circle cx="60" cy="60" r="24" fill="#FFD45C"/>' + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const r = a * Math.PI / 180; return `<line x1="${60 + Math.cos(r) * 33}" y1="${60 + Math.sin(r) * 33}" x2="${60 + Math.cos(r) * 48}" y2="${60 + Math.sin(r) * 48}"/>`; }).join(''),
  vis: '<path d="M20 60 C34 34 72 30 90 60 C72 90 34 86 20 60 Z" fill="#F28C5B"/><path d="M90 60 L110 42 L110 78 Z" fill="#F28C5B"/><circle cx="38" cy="56" r="4" fill="#2E2418" stroke="none"/><path d="M58 46 q8 14 0 28"/>',
  boom: '<rect x="52" y="70" width="16" height="38" fill="#8A5A2B"/><circle cx="60" cy="48" r="34" fill="#5E9E4A"/>',
  roos: '<path d="M60 70 V112"/><path d="M60 92 q-18 -4 -22 -16 q16 0 22 16 Z" fill="#5E9E4A"/><circle cx="60" cy="44" r="26" fill="#E85D75"/><path d="M60 44 m-10 0 a10 10 0 1 1 10 10 a6 6 0 1 1 -4 -8"/>',
  sok: '<path d="M44 12 H76 V64 L98 84 Q106 96 94 106 Q86 112 76 104 L44 76 Z" fill="#8FC1DE"/><path d="M44 26 H76"/><path d="M44 36 H76"/>',
  bal: '<circle cx="60" cy="60" r="44" fill="#FFFFFF"/><path d="M60 16 Q84 60 60 104" /><path d="M16 60 Q60 40 104 60"/><path d="M60 16 A44 44 0 0 0 23 37 Q48 44 60 16 Z" fill="#E85D75"/><path d="M104 60 Q100 92 74 102 Q70 74 104 60 Z" fill="#3D7CC9"/>',
  bus: '<rect x="12" y="28" width="96" height="62" rx="10" fill="#FFD45C"/><rect x="22" y="38" width="20" height="18" fill="#CFE6F2"/><rect x="50" y="38" width="20" height="18" fill="#CFE6F2"/><rect x="78" y="38" width="20" height="18" fill="#CFE6F2"/><circle cx="34" cy="92" r="10" fill="#2E2418"/><circle cx="86" cy="92" r="10" fill="#2E2418"/>',
  kat: '<path d="M28 44 L30 14 L50 32 H70 L90 14 L92 44 Q96 96 60 100 Q24 96 28 44 Z" fill="#F2A65A"/><circle cx="46" cy="58" r="4" fill="#2E2418" stroke="none"/><circle cx="74" cy="58" r="4" fill="#2E2418" stroke="none"/><path d="M56 70 h8 l-4 5 z" fill="#2E2418"/><path d="M60 75 v6"/><path d="M14 66 H44 M14 76 L44 72 M106 66 H76 M106 76 L76 72" stroke-width="2.5"/>',
  muis: '<ellipse cx="58" cy="72" rx="36" ry="24" fill="#B8B2A6"/><circle cx="34" cy="46" r="13" fill="#E8B4B8"/><circle cx="58" cy="42" r="13" fill="#E8B4B8"/><circle cx="34" cy="68" r="3.5" fill="#2E2418" stroke="none"/><circle cx="22" cy="76" r="4" fill="#E85D75"/><path d="M94 74 Q112 76 108 96 Q104 108 92 106"/>',
  huis: '<path d="M18 58 L60 20 L102 58" fill="#E85D75"/><rect x="26" y="56" width="68" height="50" fill="#FFFDF8"/><rect x="52" y="76" width="18" height="30" fill="#8A5A2B"/><rect x="34" y="66" width="12" height="12" fill="#CFE6F2"/><rect x="76" y="66" width="12" height="12" fill="#CFE6F2"/>',
  boek: '<path d="M60 30 Q40 20 14 24 V94 Q40 90 60 100 Z" fill="#FFFDF8"/><path d="M60 30 Q80 20 106 24 V94 Q80 90 60 100 Z" fill="#FFFDF8"/><path d="M24 40 H48 M24 52 H48 M24 64 H44 M72 40 H96 M72 52 H96 M72 64 H92" stroke-width="2.5"/>',
  ijs: '<path d="M38 56 L60 112 L82 56 Z" fill="#E8C07A"/><path d="M46 70 L74 70 M52 86 L68 86" stroke-width="2.5"/><circle cx="48" cy="46" r="16" fill="#E85D75"/><circle cx="72" cy="46" r="16" fill="#FFFDF8"/><circle cx="60" cy="28" r="15" fill="#A8774F"/>',
  bed: '<rect x="12" y="34" width="10" height="68" fill="#8A5A2B"/><rect x="98" y="54" width="10" height="48" fill="#8A5A2B"/><rect x="22" y="62" width="76" height="22" fill="#FFFDF8"/><rect x="26" y="48" width="26" height="16" rx="6" fill="#FFFDF8"/><path d="M50 62 H98 V84 H50 Z" fill="#8FC1DE"/>',
  hoed: '<ellipse cx="60" cy="86" rx="48" ry="12" fill="#3A3020"/><path d="M34 86 V36 Q60 26 86 36 V86" fill="#3A3020"/><path d="M34 70 Q60 78 86 70 V80 Q60 88 34 80 Z" fill="#E85D75"/>',
  pen: '<path d="M30 98 L22 106 L26 94 L86 22 Q94 16 100 22 Q106 28 98 36 L38 102 Z" fill="#3D7CC9"/><path d="M80 30 L92 42"/>',
  mes: '<path d="M14 82 L72 40 Q80 34 84 40 L30 92 Z" fill="#E7E7E7"/><path d="M78 44 L106 20" stroke-width="12"/><path d="M78 44 L106 20" stroke="#8A5A2B" stroke-width="6"/>',
  deur: '<rect x="30" y="10" width="60" height="100" fill="#8A5A2B"/><rect x="40" y="20" width="40" height="34" fill="#A8774F"/><rect x="40" y="62" width="40" height="38" fill="#A8774F"/><circle cx="80" cy="60" r="4" fill="#FFD45C"/>'
};

export function plaatje(woord) {
  return P[woord] ? s(P[woord], "plaatje") : '';
}

export const HEEFT_PLAATJE = (w) => !!P[w];
