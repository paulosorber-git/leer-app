// Hulpplaatjes: rekenrek-achtige vijf- en tienstructuur, getallenlijn en tientallen.

const KLEUR = { a: '#E8743B', b: '#3D7CC9' };

export function visualSvg(v) {
  if (!v) return '';
  if (v.type === 'frame') return frame(v.parts);
  if (v.type === 'lijn') return lijn(v);
  if (v.type === 'staven') return staven(v);
  if (v.type === 'klankvak') return klankvak(v.parts);
  if (v.type === 'klok') return klok(v.h, v.m);
  return '';
}

function frame(parts) {
  const total = parts.reduce((s, p) => s + p.n, 0);
  const frames = total > 10 ? 2 : 1;
  const cells = [];
  for (const p of parts) for (let i = 0; i < p.n; i++) cells.push(p.kind);
  const R = 17, G = 44;
  const fw = 5 * G + 16, fh = 2 * G + 16;
  const W = frames * fw + (frames - 1) * 24, H = fh;
  let out = `<svg class="vis" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${frames * 10} vakjes met rondjes">`;
  for (let f = 0; f < frames; f++) {
    const ox = f * (fw + 24);
    out += `<rect x="${ox + 1.5}" y="1.5" width="${fw - 3}" height="${fh - 3}" rx="8" fill="#FFFDF8" stroke="#2E2418" stroke-width="3"/>`;
    for (let i = 0; i < 10; i++) {
      const idx = f * 10 + i;
      const row = i < 5 ? 0 : 1;
      const col = i % 5;
      const cx = ox + 8 + col * G + G / 2, cy = 8 + row * G + G / 2;
      const k = cells[idx];
      if (k === 'a' || k === 'b') out += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${KLEUR[k]}" stroke="#2E2418" stroke-width="2.5"/>`;
      else if (k === 'weg') out += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#F3D9C9" stroke="#2E2418" stroke-width="2" opacity=".8"/><path d="M${cx - 10} ${cy - 10}L${cx + 10} ${cy + 10}M${cx + 10} ${cy - 10}L${cx - 10} ${cy + 10}" stroke="#2E2418" stroke-width="3" stroke-linecap="round"/>`;
      else if (k === 'leeg') out += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#2E2418" stroke-width="2.5" stroke-dasharray="5 4"/>`;
      else out += `<circle cx="${cx}" cy="${cy}" r="${R * 0.35}" fill="#E2D8C4"/>`;
    }
  }
  return out + '</svg>';
}

function lijn(v) {
  const n = v.to - v.from;
  const step = 70, W = n * step + 60, H = 96;
  let out = `<svg class="vis" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="getallenlijn van ${v.from} tot ${v.to}">`;
  out += `<line x1="10" y1="40" x2="${W - 10}" y2="40" stroke="#2E2418" stroke-width="3" stroke-linecap="round"/>`;
  for (let i = 0; i <= n; i++) {
    const x = 30 + i * step, val = v.from + i;
    out += `<line x1="${x}" y1="28" x2="${x}" y2="52" stroke="#2E2418" stroke-width="3"/>`;
    if (val === v.vraag) out += `<circle cx="${x}" cy="76" r="16" fill="#FFD45C" stroke="#2E2418" stroke-width="2.5"/><text x="${x}" y="83" text-anchor="middle" font-size="20" font-weight="700" fill="#2E2418">?</text>`;
    else out += `<text x="${x}" y="84" text-anchor="middle" font-size="22" font-weight="700" fill="#2E2418">${val}</text>`;
  }
  return out + '</svg>';
}

function staven(v) {
  const total = v.a + v.b;
  const w = 26, gap = 10, H = 10 * 18 + 8;
  const W = total * (w + gap) + 30;
  let out = `<svg class="vis" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${v.a} en ${v.b} tientallen">`;
  for (let i = 0; i < total; i++) {
    const x = 10 + i * (w + gap) + (i >= v.a ? 10 : 0);
    const c = i < v.a ? KLEUR.a : KLEUR.b;
    for (let j = 0; j < 10; j++) out += `<rect x="${x}" y="${4 + j * 18}" width="${w}" height="16" rx="3" fill="${c}" stroke="#2E2418" stroke-width="1.5"/>`;
  }
  return out + '</svg>';
}

// Klankvakjes: elk vakje is één klank (aa, oe en ui passen samen in één vakje).
function klankvak(parts) {
  const w = 74, gap = 10, H = 86;
  const W = parts.length * (w + gap) - gap + 8;
  const esc = (t) => String(t).replace(/[&<>"]/g, '');
  let out = `<svg class="vis" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${parts.length} klanken: ${parts.map(esc).join(' ')}">`;
  parts.forEach((k, i) => {
    const x = 4 + i * (w + gap);
    out += `<rect x="${x}" y="4" width="${w}" height="${H - 8}" rx="8" fill="#FFFDF8" stroke="#2E2418" stroke-width="3"/>`;
    out += `<text x="${x + w / 2}" y="${H / 2 + 12}" text-anchor="middle" font-size="34" font-weight="700" fill="#2E2418" font-family="Andika, sans-serif">${esc(k)}</text>`;
  });
  return out + '</svg>';
}

// Klok met wijzers. Kleine wijzer schuift mee met de minuten, net als een echte klok.
function klok(h, m) {
  const c = 100, R = 88;
  let out = `<svg class="vis klok" viewBox="0 0 200 200" width="220" height="220" role="img" aria-label="klok">`;
  out += `<circle cx="${c}" cy="${c}" r="${R}" fill="#FFFDF8" stroke="#2E2418" stroke-width="5"/>`;
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * 2 * Math.PI;
    const x = c + Math.sin(a) * (R - 22), y = c - Math.cos(a) * (R - 22) + 7;
    out += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="20" font-weight="700" fill="#2E2418" font-family="Andika, sans-serif">${i}</text>`;
  }
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * 2 * Math.PI, l = i % 5 === 0 ? 8 : 4;
    out += `<line x1="${(c + Math.sin(a) * (R - 2)).toFixed(1)}" y1="${(c - Math.cos(a) * (R - 2)).toFixed(1)}" x2="${(c + Math.sin(a) * (R - 2 - l)).toFixed(1)}" y2="${(c - Math.cos(a) * (R - 2 - l)).toFixed(1)}" stroke="#2E2418" stroke-width="${i % 5 === 0 ? 2.5 : 1.2}"/>`;
  }
  const am = (m / 60) * 2 * Math.PI, ah = (((h % 12) + m / 60) / 12) * 2 * Math.PI;
  out += `<line x1="${c}" y1="${c}" x2="${(c + Math.sin(ah) * 44).toFixed(1)}" y2="${(c - Math.cos(ah) * 44).toFixed(1)}" stroke="#2E2418" stroke-width="9" stroke-linecap="round"/>`;
  out += `<line x1="${c}" y1="${c}" x2="${(c + Math.sin(am) * 68).toFixed(1)}" y2="${(c - Math.cos(am) * 68).toFixed(1)}" stroke="#3D7CC9" stroke-width="5" stroke-linecap="round"/>`;
  out += `<circle cx="${c}" cy="${c}" r="6" fill="#2E2418"/>`;
  return out + '</svg>';
}
