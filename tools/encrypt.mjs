/**
 * Chiffre data/recap.local.json → data/recap.enc.json (seul fichier publié).
 *   npm run encrypt                          (demande la ou les phrases, séparées par « | »)
 *   RECAP_PASS="phrase1|phrase2" npm run encrypt (non interactif)
 *
 * Chaque phrase ouvre le récap (emplacements de clé). Casse, ponctuation et « s » final ignorés.
 *
 * Seuls les champs utiles au récap sont gardés (pas de `candidates`).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { encryptJson } from '../js/core/crypto.js';

const SRC = new URL('../data/recap.local.json', import.meta.url);
const DST = new URL('../data/recap.enc.json', import.meta.url);
const PUBLIC_FIELDS = ['names', 'start', 'totals', 'byMonth', 'peakHour', 'busiestDay', 'topEmojis', 'hearts', 'activities', 'topReelAccounts', 'reelStats', 'franglais', 'nicknames', 'together', 'featured', 'quote', 'letter', 'rome', 'copy', 'photos'];

const data = JSON.parse(readFileSync(SRC, 'utf8'));
const payload = Object.fromEntries(PUBLIC_FIELDS.filter((k) => k in data).map((k) => [k, data[k]]));

let pass = process.env.RECAP_PASS;
if (!pass) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  pass = await rl.question('Phrase(s) secrète(s), séparées par « | » : ');
  rl.close();
}
const passes = (pass ?? '').split('|').map((p) => p.trim()).filter(Boolean);
if (!passes.length || passes.some((p) => p.length < 4)) {
  console.error('✗ Phrase manquante ou trop courte (4 caractères minimum, plus long = plus sûr).');
  process.exit(1);
}
writeFileSync(DST, JSON.stringify(await encryptJson(payload, passes)));
console.log(`✓ ${DST.pathname} · ${passes.length} phrase(s) · champs : ${Object.keys(payload).join(', ')}`);
