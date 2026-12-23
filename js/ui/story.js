/**
 * Lecteur « story » : barres de progression, tap gauche/droite, bouton pause en haut à droite,
 * appui long = pause temporaire, avance auto (sauf slides `duration: 0`), compteurs animés, effets.
 *
 * Un seul minuteur, mis en pause dès qu'au moins une « raison » est active
 * (bouton, appui long, onglet masqué). La pause du bouton survit aux changements de slide.
 */
const DEFAULT_DURATION = 7000;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ICON_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>';
const ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 4l13 8-13 8z"/></svg>';

export function playStory(root, slides) {
  root.innerHTML = `
    <div class="progress">${slides.map(() => '<span><i></i></span>').join('')}</div>
    <div class="stage"></div>
    <button class="nav nav-prev" type="button" aria-label="Précédent"></button>
    <button class="nav nav-next" type="button" aria-label="Suivant"></button>
    <span class="paused-badge">Pause</span>
    <button class="pause" type="button" aria-label="Pause">${ICON_PAUSE}</button>`;
  const stage = root.querySelector('.stage');
  const bars = [...root.querySelectorAll('.progress i')];
  const pauseBtn = root.querySelector('.pause');

  const holds = new Set(); // 'button' | 'press' | 'hidden'
  let index = 0;
  let duration = 0;
  let elapsed = 0;
  let startedAt = 0;
  let timer = null;

  const bar = () => bars[index];
  const setBar = (ratio, ms = 0) => {
    bar().style.transition = ms ? `width ${ms}ms linear` : 'none';
    bar().style.width = `${ratio * 100}%`;
  };

  function run() {
    if (!duration) return setBar(1);
    if (holds.size) return setBar(elapsed / duration);
    const left = duration - elapsed;
    startedAt = performance.now();
    setBar(elapsed / duration);
    requestAnimationFrame(() => setBar(1, left));
    timer = setTimeout(() => go(index + 1), left);
  }

  function halt() {
    if (!timer) return;
    clearTimeout(timer);
    timer = null;
    elapsed = Math.min(duration, elapsed + performance.now() - startedAt);
    setBar(elapsed / duration);
  }

  function hold(reason, on) {
    const wasRunning = !holds.size;
    on ? holds.add(reason) : holds.delete(reason);
    if (on && wasRunning) halt();
    if (!on && !holds.size && !timer) run();
    const paused = holds.has('button');
    root.classList.toggle('is-paused', paused);
    pauseBtn.innerHTML = paused ? ICON_PLAY : ICON_PAUSE;
    pauseBtn.setAttribute('aria-label', paused ? 'Lecture' : 'Pause');
  }

  function go(i) {
    clearTimeout(timer);
    timer = null;
    index = Math.max(0, Math.min(slides.length - 1, i));
    const s = slides[index];
    root.dataset.theme = s.theme;
    stage.innerHTML = `<section class="slide theme-${s.theme}">${s.html}</section>`;
    stage.querySelector('[data-replay]')?.addEventListener('click', (e) => { e.stopPropagation(); go(0); });
    bars.forEach((b, k) => { b.style.transition = 'none'; b.style.width = k < index ? '100%' : '0%'; });
    animateCounts(stage);
    effects(stage, s);
    duration = s.duration ?? DEFAULT_DURATION;
    elapsed = 0;
    run();
  }

  pauseBtn.addEventListener('click', (e) => { e.stopPropagation(); hold('button', !holds.has('button')); });

  let pressTimer;
  let pressed = false;
  const bindNav = (el, step) => {
    el.addEventListener('pointerdown', () => { pressed = false; pressTimer = setTimeout(() => { pressed = true; hold('press', true); }, 220); });
    el.addEventListener('pointerup', () => { clearTimeout(pressTimer); pressed ? hold('press', false) : go(index + step); });
    el.addEventListener('pointerleave', () => { clearTimeout(pressTimer); if (pressed) hold('press', false); });
  };
  bindNav(root.querySelector('.nav-prev'), -1);
  bindNav(root.querySelector('.nav-next'), +1);
  addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') go(index + 1);
    if (e.key === 'ArrowLeft') go(index - 1);
    if (e.key === ' ') { e.preventDefault(); hold('button', !holds.has('button')); }
  });
  document.addEventListener('visibilitychange', () => hold('hidden', document.hidden));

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
