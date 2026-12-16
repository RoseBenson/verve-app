// An optional PIN, as a privacy screen for a shared device. It keeps people who pick up your phone or laptop out of the app;
// it is not encryption, and the app says so. Only a salted, slow hash of the PIN is kept, never the PIN itself.
const KEY = "verve.lock";
export const lockSupported = () => !!globalThis.crypto?.subtle;
export const validPin = (p) => /^\d{4,8}$/.test(String(p));
export function hasPin() { try { return !!localStorage.getItem(KEY); } catch { return false; } }
const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");
async function derive(pin, saltHex) {
  const salt = Uint8Array.from(saltHex.match(/../g).map((x) => parseInt(x, 16)));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 120000, hash: "SHA-256" }, key, 256));
}
export async function setPin(pin) {
  if (!validPin(pin)) throw new Error("Use 4 to 8 digits.");
  const salt = hex(crypto.getRandomValues(new Uint8Array(16))); localStorage.setItem(KEY, JSON.stringify({ salt, hash: await derive(pin, salt) }));
}
export async function checkPin(pin) {
  try { const s = JSON.parse(localStorage.getItem(KEY)); return !!s && (await derive(String(pin), s.salt)) === s.hash; } catch { return false; }
}
export function clearPin() { try { localStorage.removeItem(KEY); } catch { /* nothing to do */ } }
