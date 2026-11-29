// Voorlezen. Tijdelijk met de stem van het apparaat; in de echte versie vervangen
// door vooraf ingesproken audio (fase 5), omdat stemmen per tablet verschillen.

let voice = null;

function pickVoice() {
  if (!('speechSynthesis' in self)) return null;
  const voices = speechSynthesis.getVoices();
  return voices.find((v) => v.lang === 'nl-NL') || voices.find((v) => v.lang && v.lang.startsWith('nl')) || null;
}

if ('speechSynthesis' in self) {
  voice = pickVoice();
  speechSynthesis.addEventListener?.('voiceschanged', () => { voice = pickVoice(); });
}

export function canSpeak() {
  return 'speechSynthesis' in self;
}

export function speak(text) {
  if (!canSpeak()) return false;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'nl-NL';
    if (voice) u.voice = voice;
    u.rate = 0.9;
    speechSynthesis.speak(u);
    return true;
  } catch (e) {
    return false;
  }
}

export function stopSpeaking() {
  try { if (canSpeak()) speechSynthesis.cancel(); } catch (e) { /* niets */ }
}
