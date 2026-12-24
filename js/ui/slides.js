/**
 * Les slides du récap — chaque slide est une fonction pure (data) → { theme, html }.
 * Ton « story » : on célèbre, on ne compare jamais. Un peu d'anglais, un peu de 🍑.
 *
 * Vie privée : le code est public, donc aucun texte personnel ici. Tout ce qui est
 * propre à nous (prénoms, animal, voyage, citations, photos, légendes) vient de `d`
 * (déchiffré), notamment `d.copy`. Les valeurs par défaut sont volontairement neutres.
 */
import { ravioleSvg } from './raviole.js';
import { dogSvg } from './stickers.js';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ESC[c]);
const n = (x) => Number(x).toLocaleString('fr-FR');
const count = (x) => `<span class="count" data-count="${x}">${n(x)}</span>`;
const day = (key, opts = { day: 'numeric', month: 'long' }) => new Date(`${key}T12:00:00`).toLocaleDateString('fr-FR', opts);
const MONTHS = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const dog = (cfg) => `<div class="sticker">${dogSvg({ ears: 30, blush: true, ...cfg }, { skin: 'vera', label: '' })}</div>`;
const raviole = (cfg) => `<div class="sticker">${ravioleSvg(cfg)}</div>`;
const nameOf = (d, who) => (who === 'her' ? d.names.her : d.names.him);
/** Force le rendu emoji en couleur (❤ sans U+FE0F s'affiche sinon en glyphe texte noir). */
const emoji = (e) => ([...e].length === 1 && e.codePointAt(0) < 0x2800 ? `${e}️` : e.replace(/❤(?!️)/gu, '❤️'));
/**
 * Typographie (appliquée au TEXTE uniquement, jamais aux balises) :
 * espaces insécables pour qu'un emoji ne parte pas seul à la ligne sur iPhone,
 * et règles françaises classiques (petits mots, « », ? ! : ;, &, nombres + unités).
 */
const NB = '\u00A0';
const EMOJI_RUN = /[ \t]+((?:\p{Extended_Pictographic}|\p{Regional_Indicator}|[\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}])+)/gu;
const glueText = (t) => t
  .replace(EMOJI_RUN, `${NB}$1`)
  .replace(/«\s*([^«»]{1,14}?)\s*»/g, (_, inner) => `«${NB}${inner.replace(/ /g, NB)}${NB}»`) // « un peu » d'un bloc
  .replace(/“([^“”]{1,32})”/g, (_, inner) => `“${inner.replace(/ /g, NB)}”`) // courte citation “ ” d'un bloc
  .replace(/« /g, `«${NB}`).replace(/ »/g, `${NB}»`)
  .replace(/ ([?!:;])/g, `${NB}$1`)
  .replace(/ &amp; /g, `${NB}&amp;${NB}`)
  .replace(/(^|[\s(«])(\p{L}{1,2}|à|≈) /gu, `$1$2${NB}`) // petits mots collés au suivant
  .replace(/(\d) (?=\p{L}{1,3}\b)/gu, `$1${NB}`) // 15 h, 3 tomes…
  .replace(/\bof course\b/g, `of${NB}course`);
export const glue = (html) => html.replace(/(^|>)([^<]+)(?=<|$)/g, (_, gt, text) => gt + glueText(text));
const bubble = (d, l, i = 0) => `<blockquote class="bubble bubble-${l.who}" style="--i:${i}"><span class="bubble-who">${esc(nameOf(d, l.who))}</span>${esc(l.text)}</blockquote>`;

/** Polaroïd : vraie photo ou illustration (`art`), légende, petite note, date. */
function polaroid(item, i = 0) {
  if (!item) return '';
  const media = item.src ? `<img src="${item.src}" alt="">` : `<div class="art art-${esc(item.art)}" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>`;
  return `<figure class="polaroid" style="--i:${i}">${media}
    <figcaption><span class="pc-title">${esc(item.caption)}</span>${item.date ? `<span class="pc-date">${esc(day(item.date))}</span>` : ''}</figcaption>
    ${item.note ? `<p class="pc-note">${esc(item.note)}</p>` : ''}
  </figure>`;
}

export function buildSlides(d) {
  const t = d.totals;
  const c = d.copy ?? {};
  const photo = (id) => d.photos?.find((p) => p.id === id);
  const summerMonths = [5, 6, 7, 8]; // juin → septembre
  const summerMax = Math.max(...summerMonths.map((m) => d.byMonth[m]));
  const hp = Math.max(1, Math.round(t.words / 77000));
  const [topEmoji, ...podium] = d.topEmojis;
  const tripDelta = d.rome ? Math.round((new Date(`${d.rome}T12:00:00`) - new Date()) / 86400000) : null;
  // Une entrée de l'été peut pointer vers une photo et surcharger légende / note / date.
  const summer = (c.summer ?? [])
    .map((s) => (s.photo ? (photo(s.photo) ? { ...photo(s.photo), ...s } : null) : s))
    .filter(Boolean)
    .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''));
  const us = photo(c.us);
  const pet = c.pet ?? {};
  const rs = d.reelStats;
  const catMax = Math.max(1, ...(rs?.categories ?? []).map((k) => k.count));
  const hotReels = rs?.categories?.find((k) => k.emoji === '🍑')?.count;
  const actMax = Math.max(1, ...(d.activities ?? []).map((a) => a.count));

  return [
    {
      theme: 'cocoa', duration: 0,
      html: `<div class="duo">${raviole({ face: 'happy', mouth: 'open', heart: true })}${dog({ eyes: 'happy', mouth: 'grin' })}</div>
        <p class="kicker">${esc(d.names.her)} & ${esc(d.names.him)}</p>
        <h1 class="display">Our<br>2026</h1>
        <p class="lead">A year of messages, reels, 🥟…<br>and way too much love ❤️</p>
        <p class="tap-hint">Tap to start →</p>`,
    },
    d.start && {
      theme: 'cream',
      html: `<p class="kicker">The day we officially got together</p>
        <h2 class="display-sm">${esc(day(d.start.date))}</h2>
        <p class="big-time">${esc(d.start.time)}</p>
        <div class="chat">${d.start.lines.map((l, i) => bubble(d, l, i)).join('')}</div>
        ${d.start.after ? `<p class="aside aside-quote">${esc(d.start.after.time)} — « ${esc(d.start.after.text)} » 💘</p>` : ''}`,
    },
    {
      theme: 'rose',
      html: `<p class="kicker">This year, we sent each other</p>
        <p class="mega">${count(t.messages)}</p>
        <p class="lead">messages.</p>
        <p class="aside">Soit ${n(t.words)} mots… à peu près <strong>${hp} tomes d’Harry Potter</strong> 📚🧙‍♂️</p>`,
    },
    {
      theme: 'cream',
      html: `<p class="kicker">Our summer, month by month</p>
        <div class="bars bars-summer">${summerMonths.map((m, i) => `
          <div class="bar ${d.byMonth[m] === summerMax ? 'is-peak' : ''}" style="--h:${Math.max(6, (d.byMonth[m] / summerMax) * 100)}%;--n:${i}">
            <b>${n(d.byMonth[m])}</b><span>${MONTHS[m]}</span>
          </div>`).join('')}</div>
        <p class="lead">Et puis on s’est « un peu » rapprochés 😇</p>
        <p class="aside">Record le <strong>${esc(day(d.busiestDay.date))}</strong> : ${count(d.busiestDay.count)} messages en une seule journée. Looks like we had things to say 😏</p>`,
    },
    summer.length && {
      theme: 'sand',
      html: `<p class="kicker">Our summer: the timeline</p>
        <div class="collage">${summer.map((p, i) => polaroid(p, i)).join('')}</div>`,
    },
    {
      theme: 'night',
      html: `<p class="kicker">Reels, reels, reels</p>
        <p class="mega">${count(t.reels)}</p>
        <p class="lead">reels échangés<br>≈ ${rs?.hours ?? Math.round((t.reels * 25) / 3600)} h de scroll à deux</p>
        ${rs?.categories?.length ? `<ul class="cats">${rs.categories.map((k, i) => `
          <li style="--w:${(k.count / catMax) * 100}%;--i:${i}"><span class="cat-emoji">${esc(emoji(k.emoji))}</span><b>${n(k.count)}</b></li>`).join('')}</ul>` : ''}
        ${rs?.record ? `<p class="aside">Record : <strong>${n(rs.record.count)} reels</strong> le ${esc(day(rs.record.date))}.</p>` : ''}`,
    },
    {
      theme: 'rose', fx: 'emoji-rain', fxEmoji: emoji(topEmoji[0]),
      html: `<p class="kicker">Emoji of the year</p>
        <p class="emoji-hero">${esc(emoji(topEmoji[0]))}</p>
        <p class="lead">${count(topEmoji[1])} fois</p>
        <ol class="podium">${podium.map(([e, k], i) => `<li><span>${esc(emoji(e))}</span><small>#${i + 2} · ${n(k)}</small></li>`).join('')}</ol>
        ${d.hearts?.total && !d.topEmojis.some(([e]) => e === '❤') ? `
          <div class="hearts-extra">
            <p class="hearts-title">Et les cœurs ? <b>${count(d.hearts.total)}</b></p>
            <ul>${d.hearts.top.map(([e, k]) => `<li><span>${esc(emoji(e))}</span>${n(k)}</li>`).join('')}</ul>
            ${d.hearts.gap > 0 ? `<p class="hearts-note">❤️ rate le top 5 d’${d.hearts.gap === 1 ? 'un seul emoji' : `${n(d.hearts.gap)} emojis`} 😛</p>` : ''}
          </div>` : ''}`,
    },
    {
      theme: 'cream',
      html: `<p class="kicker">Nos petits surnoms</p>
        <ul class="words">
          ${Object.entries(d.nicknames).filter(([, k]) => k > 10).sort((a, b) => b[1] - a[1]).map(([w, k], i) => `<li style="--i:${i}"><strong>${esc(w)}</strong><span>${n(k)}</span></li>`).join('')}
        </ul>
        <div class="corner corner-raviole">${raviole({ face: 'love' })}</div>`,
    },
    {
      theme: 'cocoa',
      html: `<p class="kicker">How many « Je t’aime » ?</p>
        <p class="mega">${count(t.loveYous)}</p>
        <p class="lead">en deux langues.</p>
        <p class="aside">${d.franglais} % de nos messages sont en franglais, <em>of course</em> 🇬🇧☕</p>
        ${c.firstLove ? `<div class="love-photo">${photo(c.firstLove.photo) ? polaroid({ ...photo(c.firstLove.photo), caption: '', date: c.firstLove.date }) : ''}</div>
          <p class="aside love-text">${esc(c.firstLove.text)}</p>` : ''}`,
    },
    c.cheeky && (hotReels || t.cheeky || t.smirk) && {
      theme: 'peach', fx: 'emoji-rain', fxEmoji: '🍑',
      html: `<h2 class="display-sm">Le coin cheeky</h2>
        <ul class="peach-list">
          ${hotReels ? `<li><b>${count(hotReels)}</b> reels un peu hot ❤️‍🔥</li>` : ''}
          ${t.cheeky ? `<li><b>${count(t.cheeky)}</b> fois « cheeky »</li>` : ''}
          ${t.smirk ? `<li><b>${count(t.smirk)}</b> 😏 envoyés</li>` : ''}
        </ul>
        ${c.cheekyPhoto && photo(c.cheekyPhoto.photo) ? `<div class="cheeky-photo">${polaroid({ ...photo(c.cheekyPhoto.photo), ...c.cheekyPhoto })}</div>` : '<p class="peach-footer" aria-hidden="true">😏 😈 🔥 🫦</p>'}`,
    },
    pet.name && {
      theme: 'sage',
      html: `${photo(pet.photo) ? `<div class="pet-photo">${polaroid(photo(pet.photo))}</div>` : `<div class="vera-hero">${dog({ eyes: 'star', mouth: 'grin', ears: 45 })}</div>`}
        <p class="kicker">The real star</p>
        <h2 class="display-sm">${esc(pet.name)}</h2>
        <p class="lead">citée ${count(t.vera)} fois</p>
        ${pet.aside ? `<p class="aside">${esc(pet.aside)}</p>` : ''}`,
    },
    d.activities?.length && {
      theme: 'gold',
      html: `<p class="kicker">What we love doing</p>
        <h2 class="display-sm">Nos activités</h2>
        <ul class="acts">${d.activities.map((a, i) => `
          <li style="--w:${(a.count / actMax) * 100}%;--i:${i}"><span class="act-emoji">${esc(a.emoji)}</span><span class="act-label">${esc(a.label)}</span><b>${count(a.count)}</b></li>`).join('')}
          ${c.activitiesExtra ? `<li class="act-extra" style="--w:100%;--i:${d.activities.length}"><span class="act-emoji">${esc(c.activitiesExtra.emoji)}</span><span class="act-label">${esc(c.activitiesExtra.label)}</span><b class="infinity">${esc(c.activitiesExtra.value)}</b></li>` : ''}</ul>
        ${c.activitiesLead ? `<p class="lead act-lead">${esc(c.activitiesLead)}</p>` : ''}`,
    },
    {
      theme: 'night', fx: 'stars',
      html: `<div class="moon" aria-hidden="true"></div>
        <p class="kicker">Our hour</p>
        <p class="mega">${d.peakHour}h</p>
        <p class="lead">C’est là qu’on se parle le plus.</p>
        ${c.night ? `<p class="aside">${esc(c.night)}</p>` : ''}`,
    },
    d.featured && {
      theme: 'rose',
      html: `<p class="kicker">Cute · ${esc(day(d.featured.date))}</p>
        <h2 class="display-sm">${esc(c.featuredTitle ?? 'Un échange trop mignon')}</h2>
        <div class="chat">${d.featured.lines.map((l, i) => bubble(d, l, i)).join('')}</div>`,
    },
    d.quote && {
      theme: 'cocoa',
      html: `<p class="kicker">Quotes of the year</p>
        <p class="quote">“${esc(d.quote.text)}”</p>
        <p class="aside">— ${esc(nameOf(d, d.quote.who))}, ${esc(day(d.quote.date))}</p>
        ${c.quotes?.length ? `<ul class="more-quotes">${c.quotes.map((q, i) => `
          <li style="--i:${i}">“${esc(q.text)}”<small>— ${esc(nameOf(d, q.who))}, ${esc(day(q.date))}</small></li>`).join('')}</ul>` : ''}`,
    },
    us && {
      theme: 'sand',
      html: `<div class="us">${polaroid(us)}</div>
        <p class="lead lead-center">And above all… us.</p>`,
    },
    c.aura && {
      theme: 'aura',
      html: `<p class="kicker">Our 2026 aura</p>
        <div class="aura-card">
          <div class="aura-blob" aria-hidden="true"></div>
          <h2 class="display-sm">${esc(c.aura.title)}</h2>
          <ul class="traits">${c.aura.traits.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        </div>`,
    },
    {
      theme: 'fir', duration: 0,
      html: `<p class="kicker">And 2027 ?</p>
        ${tripDelta != null ? (tripDelta >= 0
          ? `<p class="mega">${count(tripDelta)}</p><p class="lead">${esc(c.trip ?? 'dodos avant le grand départ ✈️')}</p>`
          : `<p class="mega">${count(-tripDelta)}</p><p class="lead">${esc(c.tripPast ?? 'jours depuis le grand voyage ✈️')}</p>`) : ''}
        <div class="letter">${esc(d.letter).split(/\n{2,}/).map((para) => `<p>${para.replace(/\n/g, '<br>')}</p>`).join('')}</div>
        <p class="signature">${esc(d.names.him)} <span aria-hidden="true">♥</span></p>
        ${c.outro ? `<p class="outro">${esc(c.outro)}</p>` : ''}
        <button type="button" class="replay" data-replay>Replay ↺</button>`,
    },
  ].filter(Boolean).map((slide) => ({ ...slide, html: glue(slide.html) }));
}
