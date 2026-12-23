/**
 * Chiffrement du récap — WebCrypto (même code dans le navigateur et dans Node ≥ 20).
 *
 * Format v2 « emplacements de clé » (envelope encryption, comme LUKS) :
 *   - le contenu est chiffré UNE fois avec une clé aléatoire (AES-256-GCM) ;
 *   - cette clé est rangée dans un emplacement par phrase secrète acceptée,
 *     chiffrée par une clé dérivée de la phrase (PBKDF2-SHA256, 600 000 itérations).
 * Plusieurs phrases ouvrent donc le même contenu. Le format v1 (une seule phrase) reste lisible.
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

const lettersOnly = (pass) => pass.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Normalise une phrase secrète : seules les lettres et chiffres comptent
 * (casse, accents, espaces, ponctuation ignorés) et un « s » final est ignoré (pluriel toléré).
 */
export const normalizePass = (pass) => lettersOnly(pass).replace(/(.)s$/, '$1');

async function deriveKey(normalized, salt, iterations) {
  const base = await crypto.subtle.importKey('raw', enc.encode(normalized), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

const importContentKey = (raw) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);

/**
 * @param {unknown} obj contenu à chiffrer (sérialisé en JSON)
 * @param {string|string[]} passes phrase(s) secrète(s) acceptée(s)
 */
export async function encryptJson(obj, passes, iterations = ITERATIONS) {
  const list = [...new Set([passes].flat().map(normalizePass).filter(Boolean))];
  if (!list.length) throw new Error('Aucune phrase secrète');

  const rawKey = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await importContentKey(rawKey), enc.encode(JSON.stringify(obj)));

  const slots = await Promise.all(list.map(async (normalized) => {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const slotIv = crypto.getRandomValues(new Uint8Array(12));
    const kek = await deriveKey(normalized, salt, iterations);
    const wrapped = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: slotIv }, kek, rawKey);
    return { salt: b64(salt), iv: b64(slotIv), key: b64(wrapped) };
  }));

  return { v: 2, alg: 'AES-256-GCM ; clé rangée par emplacement (PBKDF2-SHA256)', iterations, iv: b64(iv), ct: b64(ct), slots };
}

/** @throws {Error} 'wrong-pass' si aucune phrase acceptée ne correspond */
export async function decryptJson(box, pass) {
  if (box.v === 1) return decryptV1(box, pass);
  const normalized = normalizePass(pass);
  for (const slot of box.slots) {
    let rawKey;
    try {
      const kek = await deriveKey(normalized, unb64(slot.salt), box.iterations);
      rawKey = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(slot.iv) }, kek, unb64(slot.key));
    } catch {
      continue; // pas cet emplacement : on essaie le suivant
    }
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, await importContentKey(rawKey), unb64(box.ct));
    return JSON.parse(dec.decode(pt));
  }
  throw new Error('wrong-pass');
}

/** Ancien format (une seule phrase, clé dérivée directement, pluriel non toléré). */
async function decryptV1(box, pass) {
  const key = await deriveKey(lettersOnly(pass), unb64(box.salt), box.iterations);
  try {
    return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.ct))));
  } catch {
    throw new Error('wrong-pass');
  }
}
