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

export function dutchVoices() {
  load();
  return voices.slice().sort((a, b) => score(b) - score(a)).map((v) => v.name);
}

export function setVoice(name) { chosen = name || null; }

function pickVoice() {
  load();
  if (chosen) {
    const v = voices.find((x) => x.name === chosen);
    if (v) return v;
  }
  return voices.slice().sort((a, b) => score(b) - score(a))[0] || null;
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
