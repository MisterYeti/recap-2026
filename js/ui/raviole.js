/**
 * Raviole 🥟 — mascotte en SVG pur (chaîne, sans DOM).
 * Style « sticker » : contour brun chocolat, joues roses.
 * v2 : plus de « mèches » sur le dessus. Le pincement est une bordure festonnée
 * intégrée au contour, comme une vraie raviole fermée à la main.
 */
const LINE = '#3B2418';
const DOUGH = '#F8E9CC';
const DOUGH_DARK = '#EBCF9E';
const BLUSH = '#F2A2B1';

/** Contour : demi-lune dodue + festons réguliers sur l'arc supérieur. */
const BODY = (() => {
  const cx = 100;
  const cy = 128;
  const rx = 74;
  const ry = 62;
  const bumps = 9;
  const a0 = Math.PI * 1.06; // départ à gauche, un peu sous l'horizontale
  const a1 = Math.PI * 1.94; // arrivée à droite
  const pt = (a, k = 1) => [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  const f = (n) => n.toFixed(1);
  const [sx, sy] = pt(a0);
  let d = `M${f(sx)} ${f(sy)}`;
  for (let i = 0; i < bumps; i++) {
    const am = a0 + ((i + 0.5) * (a1 - a0)) / bumps;
    const ae = a0 + ((i + 1) * (a1 - a0)) / bumps;
    const [mx, my] = pt(am, 1.13); // sommet du feston, poussé vers l'extérieur
    const [ex, ey] = pt(ae);
    d += ` Q${f(mx)} ${f(my)} ${f(ex)} ${f(ey)}`;
  }
  // flanc droit → ventre arrondi → flanc gauche
  d += ` C176 150 150 170 100 170 C50 170 24 150 ${f(sx)} ${f(sy)} Z`;
  return d;
})();

const FACES = {
  happy: `<path d="M74 122 q9 -11 18 0 M108 122 q9 -11 18 0" fill="none" stroke="${LINE}" stroke-width="5.5" stroke-linecap="round"/>`,
  open: `<circle cx="83" cy="119" r="7" fill="${LINE}"/><circle cx="117" cy="119" r="7" fill="${LINE}"/>
         <circle cx="85.5" cy="116.5" r="2.3" fill="#fff"/><circle cx="119.5" cy="116.5" r="2.3" fill="#fff"/>`,
  love: `<path d="M83 126 l-8.5 -8.5 a5.5 5.5 0 0 1 8.5 -6.5 a5.5 5.5 0 0 1 8.5 6.5 z M117 126 l-8.5 -8.5 a5.5 5.5 0 0 1 8.5 -6.5 a5.5 5.5 0 0 1 8.5 6.5 z" fill="#C8506A"/>`,
  sleepy: `<path d="M74 121 h18 M108 121 h18" stroke="${LINE}" stroke-width="5" stroke-linecap="round"/>`,
};

const MOUTHS = {
  smile: `<path d="M91 136 q9 9 18 0" fill="none" stroke="${LINE}" stroke-width="4.5" stroke-linecap="round"/>`,
  // Grand sourire ouvert, avec une petite langue rose.
  open: `<path d="M86 133 Q100 133 114 133 Q112 152 100 153 Q88 152 86 133 Z" fill="#8E2F3C" stroke="${LINE}" stroke-width="4" stroke-linejoin="round"/>
         <path d="M92 146 Q100 141 108 146 Q104 152 100 152 Q96 152 92 146 Z" fill="#FF8FA3"/>`,
  o: `<ellipse cx="100" cy="139" rx="5.5" ry="6.5" fill="#8E2F3C" stroke="${LINE}" stroke-width="3.5"/>`,
};

/**
 * @param {{ face?: keyof FACES, mouth?: keyof MOUTHS, heart?: boolean }} opts
 */
export function ravioleMarkup({ face = 'happy', mouth = 'smile', heart = false } = {}) {
  return `<g class="raviole">
    <path d="${BODY}" fill="${DOUGH}" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M46 92 Q100 70 154 92" fill="none" stroke="${DOUGH_DARK}" stroke-width="5" stroke-linecap="round" opacity=".9"/>
    <path d="M44 150 Q100 172 156 150" fill="none" stroke="${DOUGH_DARK}" stroke-width="6" stroke-linecap="round"/>
    <ellipse cx="64" cy="138" rx="11" ry="6.5" fill="${BLUSH}" opacity=".85"/>
    <ellipse cx="136" cy="138" rx="11" ry="6.5" fill="${BLUSH}" opacity=".85"/>
    ${FACES[face] ?? FACES.happy}
    ${MOUTHS[mouth] ?? MOUTHS.smile}
    ${heart ? `<path d="M164 54 l-12 -12 a7.5 7.5 0 0 1 12 -9 a7.5 7.5 0 0 1 12 9 z" fill="#C8506A" stroke="${LINE}" stroke-width="3.5" stroke-linejoin="round"/>` : ''}
  </g>`;
}

export const ravioleSvg = (opts, label = 'Raviole') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="${label}">${ravioleMarkup(opts)}</svg>`;
