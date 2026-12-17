/**
 * Chiffrement du récap — WebCrypto (même code dans le navigateur et dans Node ≥ 20).
 * PBKDF2-SHA256 (600 000 itérations) → clé AES-256-GCM. Le site ne publie que le chiffré.
 */
const enc = new TextEncoder();
const dec = new TextDecoder();
export const ITERATIONS = 600_000;

/** Base64 par blocs : un spread sur ~1 Mo dépasserait la limite d'arguments du moteur JS. */
function b64(bytes) {
  const u = new Uint8Array(bytes);
  let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}
const unb64 = (str) => Uint8Array.from(atob(str), (c) => c.charCodeAt(0));

/** Normalise la phrase secrète : seules les lettres et chiffres comptent (casse, accents, espaces, ponctuation ignorés). */
export const normalizePass = (pass) => pass.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '');

async function deriveKey(pass, salt, iterations) {
  const base = await crypto.subtle.importKey('raw', enc.encode(normalizePass(pass)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function encryptJson(obj, pass, iterations = ITERATIONS) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(pass, salt, iterations);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj)));
  return { v: 1, alg: 'PBKDF2-SHA256/AES-256-GCM', iterations, salt: b64(salt), iv: b64(iv), ct: b64(ct) };
}

/** @throws {Error} 'wrong-pass' si la phrase est incorrecte */
export async function decryptJson(box, pass) {
  const key = await deriveKey(pass, unb64(box.salt), box.iterations);
  try {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.ct));
    return JSON.parse(dec.decode(pt));
  } catch {
    throw new Error('wrong-pass');
  }
}
