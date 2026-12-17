/**
 * Lecteur « story » : barres de progression, tap gauche/droite, appui long = pause,
 * avance auto (sauf slides `duration: 0`), compteurs animés, petits effets.
 */
const DEFAULT_DURATION = 7000;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function playStory(root, slides) {
  root.innerHTML = `
    <div class="progress">${slides.map(() => '<span><i></i></span>').join('')}</div>
    <div class="stage"></div>
    <button class="nav nav-prev" type="button" aria-label="Précédent"></button>
    <button class="nav nav-next" type="button" aria-label="Suivant"></button>`;
  const stage = root.querySelector('.stage');
  const bars = [...root.querySelectorAll('.progress i')];
  let index = 0;
  let timer = null;
  let startedAt = 0;
  let remaining = 0;
  let paused = false;

  function go(i) {
    index = Math.max(0, Math.min(slides.length - 1, i));
    const s = slides[index];
    root.dataset.theme = s.theme;
    stage.innerHTML = `<section class="slide theme-${s.theme}">${s.html}</section>`;
    stage.querySelector('[data-replay]')?.addEventListener('click', (e) => { e.stopPropagation(); go(0); });
    bars.forEach((b, k) => { b.style.transition = 'none'; b.style.width = k < index ? '100%' : '0%'; });
    animateCounts(stage);
    effects(stage, s);
    schedule(s.duration ?? DEFAULT_DURATION);
  }

  function schedule(ms) {
    clearTimeout(timer);
    const bar = bars[index];
    if (!ms) { bar.style.width = '100%'; return; }
    remaining = ms;
    startedAt = performance.now();
    requestAnimationFrame(() => { bar.style.transition = `width ${ms}ms linear`; bar.style.width = '100%'; });
    timer = setTimeout(() => go(index + 1), ms);
  }

  function pause() {
    if (paused || !(slides[index].duration ?? DEFAULT_DURATION)) return;
    paused = true;
    clearTimeout(timer);
    remaining -= performance.now() - startedAt;
    const bar = bars[index];
    bar.style.width = getComputedStyle(bar).width;
    bar.style.transition = 'none';
  }

  function resume() {
    if (!paused) return;
    paused = false;
    const bar = bars[index];
    startedAt = performance.now();
    requestAnimationFrame(() => { bar.style.transition = `width ${remaining}ms linear`; bar.style.width = '100%'; });
    timer = setTimeout(() => go(index + 1), remaining);
  }

  let pressTimer;
  let longPress = false;
  const bindNav = (el, step) => {
    el.addEventListener('pointerdown', () => { longPress = false; pressTimer = setTimeout(() => { longPress = true; pause(); }, 220); });
    el.addEventListener('pointerup', () => {
      clearTimeout(pressTimer);
      if (longPress) resume();
      else go(index + step);
    });
    el.addEventListener('pointerleave', () => { clearTimeout(pressTimer); if (longPress) resume(); });
  };
  bindNav(root.querySelector('.nav-prev'), -1);
  bindNav(root.querySelector('.nav-next'), +1);
  addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === ' ') go(index + 1);
    if (e.key === 'ArrowLeft') go(index - 1);
  });
  document.addEventListener('visibilitychange', () => (document.hidden ? pause() : resume()));

  go(0);
}

function animateCounts(scope) {
  scope.querySelectorAll('[data-count]').forEach((el) => {
    const target = Number(el.dataset.count);
    if (reduced || target < 10) return;
    const t0 = performance.now();
    const dur = 1400;
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(target * (1 - (1 - p) ** 3)).toLocaleString('fr-FR');
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

function effects(scope, slide) {
  if (reduced) return;
  if (slide.fx === 'emoji-rain') {
    const layer = Object.assign(document.createElement('div'), { className: 'fx-layer', ariaHidden: 'true' });
    layer.innerHTML = Array.from({ length: 22 }, (_, i) =>
      `<span style="--x:${(i * 47) % 100}%;--d:${(i % 7) * 0.35}s;--s:${0.7 + (i % 4) * 0.25}">${slide.fxEmoji}</span>`).join('');
    scope.querySelector('.slide').append(layer);
  }
  if (slide.fx === 'stars') {
    const layer = Object.assign(document.createElement('div'), { className: 'fx-layer fx-stars', ariaHidden: 'true' });
    layer.innerHTML = Array.from({ length: 30 }, (_, i) => `<i style="--x:${(i * 61) % 100}%;--y:${(i * 37) % 60}%;--d:${(i % 5) * 0.4}s"></i>`).join('');
    scope.querySelector('.slide').prepend(layer);
  }
}
