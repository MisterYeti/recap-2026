/**
 * Les slides du récap — chaque slide est une fonction pure (data) → { theme, html }.
 * Ordre et ton façon « story » : on célèbre, on ne compare jamais.
 *
 * Vie privée : le code est public, donc aucun texte personnel ici. Tout ce qui est
 * propre à nous (prénoms, animal, voyage, citations, photos) vient de `d` (déchiffré),
 * notamment `d.copy`. Les valeurs par défaut sont volontairement neutres.
 */
import { ravioleSvg } from './raviole.js';
import { dogSvg } from './stickers.js';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ESC[c]);
/** Texte riche contrôlé (seule la balise <em> est autorisée). */
const rich = (s) => esc(s).replace(/&lt;(\/?)em&gt;/g, '<$1em>');
const n = (x) => Number(x).toLocaleString('fr-FR');
const count = (x) => `<span class="count" data-count="${x}">${n(x)}</span>`;
const day = (key, opts = { day: 'numeric', month: 'long' }) => new Date(`${key}T12:00:00`).toLocaleDateString('fr-FR', opts);
const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const dog = (cfg) => `<div class="sticker">${dogSvg({ ears: 30, blush: true, ...cfg }, { skin: 'vera', label: '' })}</div>`;
const raviole = (cfg) => `<div class="sticker">${ravioleSvg(cfg)}</div>`;
const nameOf = (d, who) => (who === 'her' ? d.names.her : d.names.him);
/** Force le rendu emoji en couleur (❤ sans U+FE0F s'affiche sinon en glyphe texte noir). */
const emoji = (e) => ([...e].length === 1 && e.codePointAt(0) < 0x2800 ? `${e}️` : e);

function polaroid(photo, i = 0) {
  if (!photo) return '';
  return `<figure class="polaroid" style="--i:${i}">
    <img src="${photo.src}" alt="">
    <figcaption>${esc(photo.caption)}<small>${esc(day(photo.date))}</small></figcaption>
  </figure>`;
}

export function buildSlides(d) {
  const t = d.totals;
  const c = d.copy ?? {};
  const photo = (id) => d.photos?.find((p) => p.id === id);
  const max = Math.max(...d.byMonth);
  const peakMonth = d.byMonth.indexOf(max);
  const hp = Math.max(1, Math.round(t.words / 77000));
  const reelHours = Math.round((t.reels * 25) / 3600);
  const [topEmoji, ...podium] = d.topEmojis;
  const daysToTrip = d.rome ? Math.max(0, Math.round((new Date(`${d.rome}T12:00:00`) - new Date()) / 86400000)) : null;
  const summer = (c.summer ?? []).map(photo).filter(Boolean);
  const us = photo(c.us);
  const pet = c.pet ?? {};

  return [
    {
      theme: 'cocoa', duration: 0,
      html: `<div class="duo">${raviole({ face: 'happy', heart: true })}${dog({ eyes: 'happy', mouth: 'grin' })}</div>
        <p class="kicker">${esc(d.names.her)} & ${esc(d.names.him)}</p>
        <h1 class="display">Notre<br>2026</h1>
        <p class="lead">Une année de messages, de reels, de 🥟<br>et de beaucoup trop de ❤️.</p>
        <p class="tap-hint">Touche pour commencer →</p>`,
    },
    {
      theme: 'cream',
      html: `<p class="kicker">Tout a commencé un</p>
        <h2 class="display-sm">${esc(day(d.first.date, { weekday: 'long', day: 'numeric', month: 'long' }))}</h2>
        <p class="big-time">à ${esc(d.first.time.replace(':', 'h'))}</p>
        <p class="aside">(${d.first.time === '11:11' ? 'fais un vœu ✨' : 'pile au bon moment'})</p>
        <blockquote class="bubble bubble-${d.first.who}"><span class="bubble-who">${esc(nameOf(d, d.first.who))}</span>${esc(d.first.text).replace(/\n/g, '<br>')}</blockquote>`,
    },
    {
      theme: 'rose',
      html: `<p class="kicker">Depuis, on s’est envoyé</p>
        <p class="mega">${count(t.messages)}</p>
        <p class="lead">messages.</p>
        <p class="aside">Soit ${n(t.words)} mots… à peu près <strong>${hp} tomes de Harry Potter</strong> 📚</p>`,
    },
    {
      theme: 'cream',
      html: `<p class="kicker">Notre année, mois par mois</p>
        <div class="bars">${d.byMonth.map((v, i) => `<div class="bar ${i === peakMonth ? 'is-peak' : ''}" style="--h:${Math.max(2, (v / max) * 100)}%"><span>${MONTHS[i]}</span></div>`).join('')}</div>
        <p class="lead">Et puis l’été s’est emballé.</p>
        <p class="aside">Record absolu le <strong>${esc(day(d.busiestDay.date))}</strong> : ${count(d.busiestDay.count)} messages en une seule journée. On avait des choses à se dire 😌</p>`,
    },
    summer.length && {
      theme: 'sand',
      html: `<p class="kicker">Notre été</p>
        <div class="collage">${summer.map((p, i) => polaroid(p, i)).join('')}</div>`,
    },
    {
      theme: 'night',
      html: `<p class="kicker">Les reels</p>
        <p class="mega">${count(t.reels)}</p>
        <p class="lead">reels échangés</p>
        <p class="aside">≈ ${reelHours} heures de scroll à deux.${d.topReelAccounts?.length ? ` Mention spéciale à <strong>@${esc((d.topReelAccounts.find(([a]) => a === 'theoffice') ?? d.topReelAccounts[0])[0])}</strong> 📺` : ''}</p>
        <div class="reel-stack" aria-hidden="true"><i></i><i></i><i></i></div>`,
    },
    {
      theme: 'rose', fx: 'emoji-rain', fxEmoji: emoji(topEmoji[0]),
      html: `<p class="kicker">L’emoji de l’année</p>
        <p class="emoji-hero">${esc(emoji(topEmoji[0]))}</p>
        <p class="lead">${count(topEmoji[1])} fois</p>
        <ol class="podium">${podium.map(([e, k], i) => `<li><span>${esc(emoji(e))}</span><small>#${i + 2} · ${n(k)}</small></li>`).join('')}</ol>`,
    },
    {
      theme: 'cream',
      html: `<p class="kicker">Nos petits noms</p>
        <ul class="words">
          ${Object.entries(d.nicknames).filter(([, k]) => k > 10).sort((a, b) => b[1] - a[1]).map(([w, k], i) => `<li style="--i:${i}"><strong>${esc(w)}</strong><span>${n(k)}</span></li>`).join('')}
        </ul>
        <div class="corner">${raviole({ face: 'love' })}</div>
        <p class="aside">Statut officiel : <strong>raviole</strong> 🥟</p>`,
    },
    {
      theme: 'cocoa',
      html: `<p class="kicker">Combien de « je t’aime » ?</p>
        <p class="mega">${count(t.loveYous)}</p>
        <p class="lead">en deux langues, <em>of course</em>.</p>
        <p class="aside">${d.franglais} % de nos messages sont en franglais.${c.franglais ? ` ${esc(c.franglais)}` : ''}</p>`,
    },
    pet.name && {
      theme: 'sage',
      html: `${photo(pet.photo) ? `<div class="pet-photo">${polaroid(photo(pet.photo))}</div>` : `<div class="vera-hero">${dog({ eyes: 'star', mouth: 'grin', ears: 45 })}</div>`}
        <p class="kicker">La vraie star de la conversation</p>
        <h2 class="display-sm">${esc(pet.name)}</h2>
        <p class="lead">citée ${count(t.vera)} fois</p>
        ${pet.aside ? `<p class="aside">${esc(pet.aside)}</p>` : ''}
        <div class="corner corner-dog">${dog({ eyes: 'star', mouth: 'grin', ears: 45 })}</div>`,
    },
    c.duo && {
      theme: 'gold',
      html: `<p class="kicker">Notre bande-son</p>
        <div class="split">
          <div><p class="mega-sm">${count(t.dance)}</p><p>fois la danse<br><small>${esc(c.duo.dance)}</small></p></div>
          <div><p class="mega-sm">${count(t.tea)}</p><p>tasses de thé<br><small>${esc(c.duo.tea)}</small></p></div>
        </div>
        <p class="lead">${rich(c.duo.title)}</p>`,
    },
    {
      theme: 'night', fx: 'stars',
      html: `<p class="kicker">Notre heure</p>
        <p class="mega">${d.peakHour}h</p>
        <p class="lead">C’est là qu’on se parle le plus.</p>
        ${c.night ? `<p class="aside">${esc(c.night)}</p>` : ''}`,
    },
    d.together && {
      theme: 'cream',
      html: `<p class="kicker">Depuis le ${esc(day(d.together.since))}</p>
        <div class="dots">${[...d.together.map].map((k) => `<i class="${k === 'n' ? 'n' : k === 's' ? 's' : ''}"></i>`).join('')}</div>
        <div class="split">
          <div><p class="mega-sm">${count(d.together.days)}</p><p>jours ensemble</p></div>
          <div><p class="mega-sm">${count(d.together.nights)}</p><p>nuits à deux</p></div>
        </div>
        <p class="aside">Un jour sur deux à se raconter, l’autre à le vivre 🤎</p>`,
    },
    d.featured && {
      theme: 'rose',
      html: `<p class="kicker">L’échange de l’année · ${esc(day(d.featured.date))}</p>
        <div class="chat">${d.featured.lines.map((l, i) => `<blockquote class="bubble bubble-${l.who}" style="--i:${i}"><span class="bubble-who">${esc(nameOf(d, l.who))}</span>${esc(l.text)}</blockquote>`).join('')}</div>`,
    },
    d.quote && {
      theme: 'cocoa',
      html: `<p class="kicker">La phrase de l’année</p>
        <p class="quote">“${esc(d.quote.text)}”</p>
        <p class="aside">— ${esc(nameOf(d, d.quote.who))}, ${esc(day(d.quote.date))}</p>`,
    },
    us && {
      theme: 'sand',
      html: `<div class="us">${polaroid(us)}</div>
        <p class="lead lead-center">Et surtout… nous.</p>`,
    },
    c.aura && {
      theme: 'aura',
      html: `<p class="kicker">Notre aura 2026</p>
        <div class="aura-card">
          <div class="aura-blob" aria-hidden="true"></div>
          <h2 class="display-sm">${esc(c.aura.title)}</h2>
          <ul class="traits">${c.aura.traits.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        </div>`,
    },
    {
      theme: 'terracotta', duration: 0,
      html: `<p class="kicker">Et 2027 ?</p>
        ${daysToTrip != null ? `<p class="mega">${count(daysToTrip)}</p><p class="lead">${esc(c.trip ?? 'dodos avant le grand départ ✈️')}</p>` : ''}
        <p class="letter">${esc(d.letter)}</p>
        <p class="signature">${esc(d.names.him)} <span aria-hidden="true">♥</span></p>
        <button type="button" class="replay" data-replay>Revoir depuis le début ↺</button>`,
    },
  ].filter(Boolean);
}
