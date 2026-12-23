/** Icônes « Our 2026 » : la Raviole happy sur fond chocolat. npm run icons */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ravioleMarkup } from '../js/ui/raviole.js';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'icons');
const S = 512;
const svg = (pad) => {
  const scale = (S * (1 - 2 * pad)) / 200;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}">
  <defs><radialGradient id="bg" cx="50%" cy="25%" r="85%"><stop offset="0" stop-color="#7a4a30"/><stop offset="1" stop-color="#2a170e"/></radialGradient>
  <filter id="st" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="4" result="g"/><feFlood flood-color="#fff"/><feComposite in2="g" operator="in" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
  <rect width="${S}" height="${S}" fill="url(#bg)"/>
  <text x="${S / 2}" y="${S * 0.9}" text-anchor="middle" font-family="Baskerville, Georgia, serif" font-style="italic" font-weight="700" font-size="${S * 0.16}" fill="#eaa1b0">2026</text>
  <g transform="translate(${S * pad} ${S * pad - S * 0.06}) scale(${scale * 0.92})" filter="url(#st)">${ravioleMarkup({ face: 'happy', mouth: 'open', heart: true })}</g>
</svg>`;
};
for (const [name, pad, pngs] of [['icon.svg', 0.12, [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]], ['icon-maskable.svg', 0.22, [['icon-maskable-512.png', 512]]]]) {
  const p = join(DIR, name);
  writeFileSync(p, svg(pad));
  for (const [png, size] of pngs) execFileSync('rsvg-convert', ['-w', String(size), '-h', String(size), p, '-o', join(DIR, png)]);
}
console.log('✓ icons');
