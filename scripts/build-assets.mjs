// Writes the brand SVGs (logo, banners, social card, favicon) in the retro
// terminal identity of the website: the same pixel hawk as the boot screen,
// amber phosphor on a dark CRT, or ink on greenbar teletype paper.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { pixelHawk } from './crt-art.mjs';

const root = new URL('../', import.meta.url);

export const palette = {
  screen: '#0b0803',
  amber: '#ffb52e',
  dim: '#c88f2c',
  paper: '#fbf9f1',
  band: '#e4f0dc',
  ink: '#1f2430',
  ribbon: '#b3261e',
};

const mono = `'VT323','Courier Prime',ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const blinkStyle = `<style>@keyframes th-blink{0%,55%{opacity:1}60%,100%{opacity:0}}.th-cursor{animation:th-blink 1.1s steps(1) infinite}@media (prefers-reduced-motion:reduce){.th-cursor{animation:none}}</style>`;

// The pixel hawk in one color, placed at (x, y) with `px` units per pixel.
const bird = (x, y, px, color) => `<g transform="translate(${x} ${y}) scale(${px})" color="${color}" shape-rendering="crispEdges">${pixelHawk({ mono: true })}</g>`;

// Shared CRT defs: scanlines, a vignette and a soft glow, ids prefixed per file.
function crtDefs(p, w, h) {
  return `<defs>
<pattern id="${p}s" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="2" fill="#000" opacity=".35"/></pattern>
<radialGradient id="${p}g" cx="0.5" cy="0.5" r="0.7"><stop offset="0" stop-color="${palette.amber}" stop-opacity=".10"/><stop offset=".7" stop-color="${palette.amber}" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
<filter id="${p}f" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<rect width="${w}" height="${h}" fill="${palette.screen}"/>`;
}
const crtOverlay = (p, w, h) => `<rect width="${w}" height="${h}" fill="url(#${p}s)"/><rect width="${w}" height="${h}" fill="url(#${p}g)"/>`;

// A text mode window frame: double rule with a title cut into the top edge.
function frame(x, y, w, h, title, color, bg) {
  const tw = title.length * 10 + 24;
  return `<g fill="none" stroke="${color}" stroke-width="2"><rect x="${x}" y="${y}" width="${w}" height="${h}"/><rect x="${x + 6}" y="${y + 6}" width="${w - 12}" height="${h - 12}"/></g>` +
    `<rect x="${x + 24}" y="${y - 4}" width="${tw}" height="16" fill="${bg}"/>` +
    `<text x="${x + 36}" y="${y + 9}" font-family="${mono}" font-size="20" fill="${color}">${esc(title)}</text>`;
}

const bootLines = [
  ['color level', 'truecolor'],
  ['unicode', 'yes'],
  ['hyperlinks', 'yes'],
  ['size', '120 x 34'],
  ['ci', 'none'],
];
function bootLog(x, y, color, ok, lh, size) {
  return bootLines
    .map(([k, v], i) => {
      const row = `${k} ${'.'.repeat(14 - k.length)} ${v.padEnd(10)}`;
      return `<text x="${x}" y="${y + i * lh}" font-family="${mono}" font-size="${size}" fill="${color}" xml:space="preserve">${esc(row)}<tspan fill="${ok}">[ OK ]</tspan></text>`;
    })
    .join('');
}

function bannerDark() {
  const w = 1280, h = 400, a = palette.amber;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t">
<title id="t">ttyhawk: know what the terminal can do, in one tiny call</title>
${blinkStyle}
${crtDefs('bd', w, h)}
<g filter="url(#bdf)">
${frame(28, 28, w - 56, h - 56, 'TTYHAWK', palette.dim, palette.screen)}
${bird(78, 58, 11, a)}
<text x="400" y="168" font-family="${mono}" font-size="112" fill="${a}">ttyhawk<tspan class="th-cursor">_</tspan></text>
<text x="404" y="214" font-family="${mono}" font-size="28" fill="${palette.dim}">Know what the terminal can do, in one tiny call.</text>
<text x="404" y="270" font-family="${mono}" font-size="26" fill="${a}">$ npm i ttyhawk</text>
${bootLog(880, 250, palette.dim, a, 22, 18)}
</g>
${crtOverlay('bd', w, h)}
</svg>
`;
}

function bannerLight() {
  const w = 1280, h = 400, ink = palette.ink, red = palette.ribbon;
  let bands = '';
  for (let y = 0; y < h; y += 64) bands += `<rect x="48" y="${y}" width="${w - 96}" height="32" fill="${palette.band}"/>`;
  let holes = '';
  for (let y = 20; y < h; y += 40) holes += `<circle cx="24" cy="${y}" r="8" fill="#e9e4d4"/><circle cx="${w - 24}" cy="${y}" r="8" fill="#e9e4d4"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t">
<title id="t">ttyhawk: know what the terminal can do, in one tiny call</title>
${blinkStyle}
<rect width="${w}" height="${h}" fill="${palette.paper}"/>
${bands}
<path d="M48 0V${h}M${w - 48} 0V${h}" stroke="#d6d0bd" stroke-width="2" stroke-dasharray="2 6"/>
${holes}
${bird(92, 58, 11, ink)}
<text x="400" y="168" font-family="${mono}" font-size="112" fill="${ink}">ttyhawk<tspan class="th-cursor" fill="${red}">_</tspan></text>
<text x="404" y="214" font-family="${mono}" font-size="28" fill="${ink}" opacity=".78">Know what the terminal can do, in one tiny call.</text>
<text x="404" y="270" font-family="${mono}" font-size="26" fill="${red}">$ npm i ttyhawk</text>
${bootLog(880, 250, ink, red, 22, 18)}
</svg>
`;
}

function og() {
  const w = 1200, h = 630, a = palette.amber;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t">
<title id="t">ttyhawk: terminal capability detection for Node, Bun and Deno</title>
${crtDefs('og', w, h)}
<g filter="url(#ogf)">
${frame(32, 32, w - 64, h - 64, 'TTYHAWK', palette.dim, palette.screen)}
${bird(84, 120, 15, a)}
<text x="490" y="250" font-family="${mono}" font-size="136" fill="${a}">ttyhawk<tspan class="th-cursor">_</tspan></text>
<text x="494" y="310" font-family="${mono}" font-size="36" fill="${palette.dim}">Know what the terminal can do,</text>
<text x="494" y="352" font-family="${mono}" font-size="36" fill="${palette.dim}">in one tiny call.</text>
${bootLog(494, 420, palette.dim, a, 30, 24)}
</g>
${crtOverlay('og', w, h)}
</svg>
`;
}

const tile = `<rect width="64" height="64" rx="6" fill="${palette.screen}"/>${bird(8, 5, 2, palette.amber)}<rect class="th-cursor" x="48" y="50" width="8" height="4" fill="${palette.amber}"/>`;

const logo = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" role="img" aria-labelledby="t">
<title id="t">ttyhawk logo: a pixel hawk perched on a terminal cursor</title>
${blinkStyle}
${tile}
</svg>
`;

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${tile}</svg>
`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(new URL('assets/logo.svg', root), logo);
  writeFileSync(new URL('assets/banner-light.svg', root), bannerLight());
  writeFileSync(new URL('assets/banner-dark.svg', root), bannerDark());
  writeFileSync(new URL('docs/og.svg', root), og());
  writeFileSync(new URL('docs/favicon.svg', root), favicon);
  console.log('assets written');
}
