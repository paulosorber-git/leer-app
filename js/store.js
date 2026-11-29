// Opslag op het apparaat: IndexedDB, met localStorage als reserve.
// Let op: Safari kan deze opslag wissen. In een volgende stap komt synchronisatie
// met een server in de EU (zie fase 5); tot die tijd kan de ouder een kopie bewaren.

const DB = 'leer-app';
const STORE = 'kv';
const KEY = 'profiel';
const LS = 'leer-app-profiel';

function openDb() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in self)) return reject(new Error('geen IndexedDB'));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx(mode, fn) {
  return openDb().then((db) => new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(req && req.result);
    t.onerror = () => reject(t.error);
  }));
}

export async function loadProfile() {
  try {
    const v = await tx('readonly', (s) => s.get(KEY));
    if (v) return v;
  } catch (e) { /* val terug op localStorage */ }
  try {
    const raw = localStorage.getItem(LS);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

let timer = null;
export function saveProfile(p) {
  clearTimeout(timer);
  timer = setTimeout(() => saveNow(p), 150);
}

export async function saveNow(p) {
  const copy = JSON.parse(JSON.stringify(p));
  try { await tx('readwrite', (s) => s.put(copy, KEY)); } catch (e) { /* reserve hieronder */ }
  try { localStorage.setItem(LS, JSON.stringify(copy)); } catch (e) { /* geen opslag beschikbaar */ }
}

export async function clearProfile() {
  clearTimeout(timer);
  try { await tx('readwrite', (s) => s.delete(KEY)); } catch (e) { /* niets */ }
  try { localStorage.removeItem(LS); } catch (e) { /* niets */ }
}

// Vraag de browser om de opslag niet zomaar op te ruimen.
export async function askPersistent() {
  try {
    if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist();
  } catch (e) { /* niet ondersteund */ }
  return false;
}
