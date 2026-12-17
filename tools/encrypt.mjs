/**
 * Chiffre data/recap.local.json → data/recap.enc.json (seul fichier publié).
 *   npm run encrypt                 (demande la phrase secrète)
 *   RECAP_PASS="…" npm run encrypt  (non interactif)
 *
 * Seuls les champs utiles au récap sont gardés (pas de `candidates`).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { encryptJson } from '../js/core/crypto.js';

const SRC = new URL('../data/recap.local.json', import.meta.url);
const DST = new URL('../data/recap.enc.json', import.meta.url);
const PUBLIC_FIELDS = ['names', 'first', 'totals', 'byMonth', 'peakHour', 'busiestDay', 'topEmojis', 'topReelAccounts', 'franglais', 'nicknames', 'together', 'featured', 'quote', 'letter', 'rome', 'copy', 'photos'];

const data = JSON.parse(readFileSync(SRC, 'utf8'));
const payload = Object.fromEntries(PUBLIC_FIELDS.filter((k) => k in data).map((k) => [k, data[k]]));

let pass = process.env.RECAP_PASS;
if (!pass) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  pass = await rl.question('Phrase secrète (elle devra la taper pour ouvrir le récap) : ');
  rl.close();
}
if (!pass || pass.trim().length < 6) {
  console.error('✗ Phrase trop courte (6 caractères minimum, plus long = mieux).');
  process.exit(1);
}
writeFileSync(DST, JSON.stringify(await encryptJson(payload, pass)));
console.log(`✓ ${DST.pathname} (${Object.keys(payload).join(', ')})`);
