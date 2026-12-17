import { decryptJson } from './core/crypto.js';
import { buildSlides } from './ui/slides.js';
import { playStory } from './ui/story.js';
import { ravioleSvg } from './ui/raviole.js';
import { dogSvg } from './ui/stickers.js';

const SAVED = 'recap2026.pass';
const lock = document.getElementById('lock');
const story = document.getElementById('story');
const form = document.getElementById('lockForm');
const error = document.getElementById('lockError');

document.getElementById('lockMascots').innerHTML =
  `<div class="sticker">${ravioleSvg({ face: 'sleepy', mouth: 'o' })}</div>` +
  `<div class="sticker">${dogSvg({ eyes: 'squeeze', mouth: 'smile', ears: 20, blush: true }, { skin: 'vera', label: 'Vera' })}</div>`;

function start(data) {
  lock.hidden = true;
  story.hidden = false;
  playStory(story, buildSlides(data));
}

async function loadBox() {
  const res = await fetch('data/recap.enc.json', { cache: 'no-store' });
  if (!res.ok) throw new Error('missing');
  return res.json();
}

async function unlock(pass, { remember = true } = {}) {
  const box = await loadBox();
  const data = await decryptJson(box, pass);
  if (remember) sessionStorage.setItem(SAVED, pass);
  start(data);
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const pass = new FormData(form).get('pass').toString();
  form.classList.add('is-busy');
  error.textContent = '';
  try {
    await unlock(pass);
  } catch (err) {
    error.textContent = err.message === 'wrong-pass' ? 'Hmm… ce n’est pas ça. Essaie encore 🥟' : 'Le récap n’est pas encore prêt.';
    form.classList.remove('is-busy');
    form.animate?.([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 300 });
  }
});

// Dev : aperçu local sans chiffrement (le fichier .local.json n'est jamais publié).
const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
if (isLocal && new URLSearchParams(location.search).has('local')) {
  fetch('data/recap.local.json').then((r) => r.json()).then(start);
} else {
  const saved = sessionStorage.getItem(SAVED);
  if (saved) unlock(saved, { remember: false }).catch(() => sessionStorage.removeItem(SAVED));
}

fetch('data/hint.txt').then((r) => (r.ok ? r.text() : '')).then((t) => {
  if (t.trim()) document.getElementById('lockHint').textContent = t.trim();
}).catch(() => {});
