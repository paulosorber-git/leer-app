// Voorlezen.
// 1. Is er een ingesproken bestand voor deze zin (audio/), dan spelen we dat af.
// 2. Anders de stem van het apparaat, bij voorkeur een Nederlandse vrouwenstem,
//    iets hoger en rustiger zodat hij vriendelijker klinkt voor kinderen.

const FEMALE = ['claire', 'ellen', 'flo', 'sandy', 'shelley', 'lotte', 'colette', 'fenna', 'vrouw', 'female'];
let voices = [];
let chosen = null; // naam van de gekozen stem (instelling van de ouder)
let audioMap = null;
let current = null;

function load() {
  if (!('speechSynthesis' in self)) return;
  voices = speechSynthesis.getVoices().filter((v) => v.lang && v.lang.toLowerCase().startsWith('nl'));
}
if ('speechSynthesis' in self) {
  load();
  speechSynthesis.addEventListener?.('voiceschanged', load);
}

const score = (v) => {
  const n = v.name.toLowerCase();
  let s = 0;
  if (FEMALE.some((f) => n.includes(f))) s += 10;
  if (/premium|enhanced|verbeterd|natural|neural/.test(n)) s += 5;
  if (v.lang === 'nl-NL') s += 2;
  if (n.includes('grandpa') || n.includes('rocko') || n.includes('reed') || n.includes('eddy')) s -= 5;
  return s;
};

const quality = (v) => (/premium/i.test(v.voiceURI + v.name) ? 2 : /enhanced|verbeterd/i.test(v.voiceURI + v.name) ? 1 : 0);
const label = (v) => {
  const base = v.name.replace(/\s*\(.*\)\s*$/, '').trim();
  const taal = v.lang === 'nl-BE' ? 'Vlaams' : 'Nederlands';
  const q = quality(v) === 2 ? ', premium' : quality(v) === 1 ? ', verbeterd' : '';
  return `${base} (${taal}${q})`;
};

// iOS geeft sommige stemmen dubbel door. We tonen elke stem één keer en houden
// bij dubbele namen de beste kwaliteit.
function uniqueVoices() {
  load();
  const best = new Map();
  for (const v of voices) {
    const k = label(v);
    const prev = best.get(k);
    if (!prev || (v.localService && !prev.localService)) best.set(k, v);
  }
  return [...best.values()].sort((a, b) => score(b) + quality(b) * 3 - (score(a) + quality(a) * 3));
}

// Lijst voor het ouderslot: [{ id, label }]
export function dutchVoices() {
  return uniqueVoices().map((v) => ({ id: v.voiceURI || v.name, label: label(v) }));
}

export function setVoice(id) { chosen = id || null; }

function pickVoice() {
  const list = uniqueVoices();
  if (chosen) {
    const v = list.find((x) => x.voiceURI === chosen) || list.find((x) => x.name === chosen);
    if (v) return v;
  }
  return list[0] || null;
}

// Ingesproken zinnen: audio/index.json koppelt een zin aan een bestand.
export async function loadAudio(base = 'audio/') {
  try {
    const res = await fetch(base + 'index.json', { cache: 'no-cache' });
    if (res.ok) audioMap = { base, map: await res.json() };
  } catch (e) { audioMap = null; }
}

export const norm = (t) => t.toLowerCase().replace(/[−–]/g, '-').replace(/[^a-z0-9à-ÿ+\- ]/g, '').replace(/\s+/g, ' ').trim();

export function hasRecording(text) {
  return !!(audioMap && audioMap.map[norm(text)]);
}

export function canSpeak() {
  return 'speechSynthesis' in self || !!audioMap;
}

export function speak(text) {
  stopSpeaking();
  const file = audioMap && audioMap.map[norm(text)];
  if (file) {
    try {
      current = new Audio(audioMap.base + file);
      current.play().catch(() => deviceSpeak(text));
      return true;
    } catch (e) { /* val terug op de stem van het apparaat */ }
  }
  return deviceSpeak(text);
}

function deviceSpeak(text) {
  if (!('speechSynthesis' in self)) return false;
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'nl-NL';
    const v = pickVoice();
    if (v) { u.voice = v; u.lang = v.lang; }
    u.rate = 0.88;
    u.pitch = 1.15;
    speechSynthesis.speak(u);
    return true;
  } catch (e) {
    return false;
  }
}

export function stopSpeaking() {
  try { if (current) { current.pause(); current = null; } } catch (e) { /* niets */ }
  try { if ('speechSynthesis' in self) speechSynthesis.cancel(); } catch (e) { /* niets */ }
}
