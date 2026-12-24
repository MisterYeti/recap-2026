/**
 * Calcule les stats du récap à partir des exports WhatsApp + Instagram (en local).
 * Sortie : data/recap.local.json (ignoré par git) — à relire, puis `npm run encrypt`.
 *
 *   npm run data
 *
 * Réglages perso (dossier des exports, noms, mots-clés, exclusions) dans
 * data/config.local.json — ignoré par git, car ce dépôt est public.
 *
 * Volontairement « célébration » : uniquement des agrégats tendres et drôles,
 * aucune comparaison entre nous (qui écrit le plus, délais…), rien d'intime.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const CFG = JSON.parse(readFileSync(new URL('../data/config.local.json', import.meta.url), 'utf8'));
const BASE = CFG.exportsDir.replace(/^~/, homedir());
const WA_ZIP = readdirSync(BASE).find((f) => /^WhatsApp Chat.*\.zip$/.test(f));
const IG_DIR = join(BASE, 'your_instagram_activity/messages/inbox');
const IG_CONV = readdirSync(IG_DIR).find((d) => d.startsWith(CFG.igConversationPrefix));
const rx = (src, flags = 'gi') => new RegExp(src, flags);
const OUT = new URL('../data/recap.local.json', import.meta.url);
const YEAR = 2026;

/* ---------- Chargement ---------- */
const msgs = [];
const waText = execFileSync('unzip', ['-p', join(BASE, WA_ZIP), '_chat.txt'], { maxBuffer: 64 * 1024 * 1024 }).toString('utf8');
const WA_LINE = /^\[(\d\d)\/(\d\d)\/(\d{4}) (\d\d):(\d\d):(\d\d)\] ([^:]+): (.*)$/;
for (const raw of waText.split(/\r?\n/)) {
  const line = raw.replace(/‎/g, '');
  const m = line.match(WA_LINE);
  if (m) {
    const [, d, mo, y, h, mi, s, who, txt] = m;
    msgs.push({ t: new Date(+y, +mo - 1, +d, +h, +mi, +s), src: 'WA', who: who.startsWith(CFG.herSender.wa) ? 'her' : 'him', txt, kind: kindOfWa(txt), reacts: [] });
  } else if (msgs.length) msgs.at(-1).txt += `\n${line}`;
}
function kindOfWa(txt) {
  if (/chiffrés de bout en bout/.test(txt)) return 'system';
  if (/(image|vidéo|audio) absente|GIF retiré|sticker omis|document omis/.test(txt)) return 'media';
  if (/Appel (vocal|vidéo)/.test(txt)) return 'call';
  return 'text';
}
const fix = (s) => (typeof s === 'string' ? Buffer.from(s, 'latin1').toString('utf8') : '');
for (const f of readdirSync(join(IG_DIR, IG_CONV)).filter((f) => /^message_\d+\.json$/.test(f))) {
  const j = JSON.parse(readFileSync(join(IG_DIR, IG_CONV, f), 'utf8'));
  for (const m of j.messages) {
    msgs.push({
      t: new Date(m.timestamp_ms), src: 'IG', who: fix(m.sender_name) === CFG.herSender.ig ? 'her' : 'him',
      txt: fix(m.content), kind: m.share ? 'reel' : (m.photos || m.videos || m.audio_files || m.gifs) ? 'media' : 'text',
      owner: m.share ? fix(m.share.original_content_owner) : '', cap: m.share ? fix(m.share.share_text) : '', reacts: (m.reactions ?? []).map((r) => fix(r.reaction)),
    });
  }
}
msgs.sort((a, b) => a.t - b.t);

// Contenu uniquement : on retire les lignes générées par Instagram (« Liked a message »,
// mise à jour d'un message) et les doublons d'export d'un message modifié.
const AUTO = /^(Liked a message|A aimé un message|.* a aimé un message)$/i;
const stripEdit = (t) => t.replace(/\s*\((edited|modifié)\)\s*$/i, '');
const deduped = [];
for (const m of msgs) {
  if (m.src === 'IG' && AUTO.test(m.txt.trim())) continue;
  const prev = deduped.at(-1);
  if (prev && prev.who === m.who && m.kind === 'text' && prev.kind === 'text' && m.t - prev.t < 120000
      && stripEdit(prev.txt) === stripEdit(m.txt)) {
    deduped[deduped.length - 1] = { ...m, txt: stripEdit(m.txt) }; // on garde la version finale
    continue;
  }
  deduped.push(m);
}
msgs.length = 0;
msgs.push(...deduped);
const all = msgs.filter((m) => m.kind !== 'system' && m.t.getFullYear() === YEAR);
const texts = all.filter((m) => m.kind === 'text' && m.txt && !/^(Liked a message|.* a envoyé une pièce jointe\.?|Vous avez envoyé une pièce jointe\.?)$/.test(m.txt));

/* ---------- Agrégats ---------- */
const count = (re) => texts.reduce((n, m) => n + (m.txt.match(re)?.length ?? 0), 0);
const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const first = all.find((m) => m.kind === 'text');
const firstLove = texts.find((m) => /je t.?aime|love (you|u)\b/i.test(m.txt));

const byMonth = Array(12).fill(0);
all.forEach((m) => byMonth[m.t.getMonth()]++);

const byHour = Array(24).fill(0);
all.forEach((m) => byHour[m.t.getHours()]++);
const peakHour = byHour.indexOf(Math.max(...byHour));

const byDay = new Map();
all.forEach((m) => byDay.set(key(m.t), (byDay.get(key(m.t)) ?? 0) + 1));
const [busiestDay, busiestCount] = [...byDay].sort((a, b) => b[1] - a[1])[0];

const EMOJI = /\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic})*/gu;
const emojiCount = new Map();
texts.forEach((m) => (m.txt.match(EMOJI) ?? []).forEach((e) => emojiCount.set(e.replace(/️/g, ''), (emojiCount.get(e.replace(/️/g, '')) ?? 0) + 1)));
const ranked = [...emojiCount].sort((a, b) => b[1] - a[1]);
const topEmojis = ranked.slice(0, 5);
// Les cœurs (contenu des messages uniquement : ni réactions, ni nom de contact).
const HEART = /^(?:❤|💘|💕|💖|💗|💓|💞|💝|🤎|🧡|💛|💚|💙|💜|🖤|🤍|♥)(?:‍.*)?$/u;
const heartList = ranked.filter(([e, k]) => HEART.test(e) && k >= 5 && !(CFG.heartsExclude ?? []).includes(e));
const hearts = {
  total: heartList.reduce((sum, [, k]) => sum + k, 0),
  top: heartList.slice(0, 5),
  rank: ranked.findIndex(([e]) => e === '❤') + 1,
  gap: (() => { const i = ranked.findIndex(([e]) => e === '❤'); return i > 4 ? ranked[4][1] - ranked[i][1] : 0; })(),
};

const reels = all.filter((m) => m.kind === 'reel');
const owners = new Map();
reels.forEach((r) => r.owner && owners.set(r.owner, (owners.get(r.owner) ?? 0) + 1));

// Catégories de reels (mots-clés dans config.local.json) : légende + réaction + réponse de l'autre dans les 10 min.
// Un reel peut compter dans plusieurs catégories.
const reelCats = (CFG.reelCategories ?? []).map((c) => ({ ...c, re: rx(c.regex, 'iu'), n: 0 }));
const igAll = msgs.filter((m) => m.src === 'IG');
igAll.forEach((m, i) => {
  if (m.kind !== 'reel' || m.t.getFullYear() !== YEAR) return;
  let context = `${m.cap} ${m.txt} ${m.reacts.join(' ')}`;
  for (const next of igAll.slice(i + 1, i + 6)) {
    if (next.t - m.t > 10 * 60 * 1000) break;
    if (next.who !== m.who && next.kind !== 'reel') context += ` ${next.txt}`;
  }
  reelCats.forEach((c) => c.re.test(context) && c.n++);
});
const reelsByDay = new Map();
reels.forEach((r) => reelsByDay.set(key(r.t), (reelsByDay.get(key(r.t)) ?? 0) + 1));
const [reelRecordDay, reelRecordCount] = [...reelsByDay].sort((a, b) => b[1] - a[1])[0] ?? [];

const EN = /\b(baby|babe|love|you|the|so|cute|cheeky|yes|please|good|night|morning|miss|can|my|girl|boy|sweet|tea|what|really|definitely|always)\b/i;
const franglais = Math.round((texts.filter((m) => EN.test(m.txt)).length / texts.length) * 100);

const nicknames = {
  'mignon(ne)': count(/\bmignon(ne)?s?\b/gi),
  'baby': count(/\bbab(y|e)\b/gi),
  'mon amour': count(/mon amour/gi),
  'bébé': count(/\bbébé\b/gi),
  '🥟': count(/🥟/g),
};

/* ---------- Candidats « message qui a fait fondre » ---------- */
// Score = cœurs mis en réaction + émotions dans les réponses de l'autre dans les 10 min.
const SOFT = /❤|💘|💕|💖|🥹|😭|🥰|😍|💗/gu;
const NOT_FOR_RECAP = rx(CFG.excludeRegex, 'iu');
const idx = new Map(all.map((m, i) => [m, i]));
const candidates = texts
  .filter((m) => m.txt.length >= 25 && m.txt.length <= 260 && !NOT_FOR_RECAP.test(m.txt))
  .map((m) => {
    const i = idx.get(m);
    let score = m.reacts.filter((r) => /❤|😍|🥰|🥹|💘/u.test(r)).length * 3;
    for (let j = i + 1; j < Math.min(all.length, i + 8); j++) {
      const n = all[j];
      if (n.t - m.t > 10 * 60 * 1000) break;
      if (n.who !== m.who && n.kind === 'text') score += Math.min(6, n.txt.match(SOFT)?.length ?? 0);
    }
    return { date: key(m.t), who: m.who, text: m.txt, score };
  })
  .sort((a, b) => b.score - a.score)
  .slice(0, 25);

/* ---------- Sortie ---------- */
const data = {
  generatedAt: new Date().toISOString(),
  names: CFG.names,
  first: { date: key(first.t), time: first.t.toTimeString().slice(0, 5), who: first.who, text: first.txt.replace(/\r/g, '').split('\n').slice(0, 3).join('\n').trim() },
  firstLove: firstLove && { date: key(firstLove.t) },
  totals: {
    messages: all.length,
    texts: texts.length,
    reels: reels.length,
    calls: all.filter((m) => m.kind === 'call').length,
    words: texts.reduce((n, m) => n + m.txt.split(/\s+/).filter(Boolean).length, 0),
    loveYous: count(/je t.?aime|love (you|u)\b|i love you/gi),
    vera: CFG.petRegex ? count(rx(CFG.petRegex)) : 0,
    tea: CFG.teaRegex ? count(rx(CFG.teaRegex)) : 0,
    dance: CFG.danceRegex ? count(rx(CFG.danceRegex)) : 0,
    songs: count(/open\.spotify\.com\/track/g),
    peach: count(/🍑/gu),
    smirk: count(/😏/gu),
    cheeky: CFG.cheekyRegex ? count(rx(CFG.cheekyRegex)) : 0,
  },
  byMonth,
  peakHour,
  busiestDay: { date: busiestDay, count: busiestCount },
  topEmojis,
  hearts,
  activities: (CFG.activities ?? []).map((a) => ({ emoji: a.emoji, label: a.label, count: count(rx(a.regex)) })).sort((a, b) => b.count - a.count),
  topReelAccounts: [...owners].sort((a, b) => b[1] - a[1]).slice(0, 5),
  reelStats: {
    creators: owners.size,
    hours: Math.round((reels.length * 25) / 3600),
    record: reelRecordDay && { date: reelRecordDay, count: reelRecordCount },
    categories: reelCats.filter((c) => c.n > 0).sort((a, b) => b.n - a.n).map((c) => ({ label: c.label, emoji: c.emoji, count: c.n })),
  },
  franglais,
  nicknames,
  together: CFG.together,
  featured: null, // ← choisir parmi `candidates` (copier { date, who, text })
  letter: 'Écris ici ton petit mot de fin ❤️',
  candidates,
};
// Les champs choisis à la main sont conservés d'un recalcul à l'autre.
const CURATED = ['start', 'featured', 'quote', 'letter', 'rome', 'copy', 'photos', 'together'];
if (existsSync(OUT)) {
  const prev = JSON.parse(readFileSync(OUT, 'utf8'));
  for (const k of CURATED) if (prev[k] != null) data[k] = prev[k];
}
writeFileSync(OUT, JSON.stringify(data, null, 2));
console.log(`✓ ${OUT.pathname}`);
console.log(`  ${data.totals.messages} messages · ${data.totals.reels} reels · ${topEmojis.map(([e, n]) => `${e}×${n}`).join(' ')}`);
if (!existsSync(OUT)) process.exit(1);
