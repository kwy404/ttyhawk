// Writes the brand SVGs (logo, banners, social card, favicon) from one set of
// hand drawn shapes, so every asset shows the same hawk.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { hawkScene } from './illustrations.mjs';

const root = new URL('../', import.meta.url);

export const palette = {
  ink: '#0d1424',
  amber: '#f6a823',
  rust: '#c4501b',
  mint: '#34e3a4',
  cream: '#ffe6b8',
};

/**
 * The hawk on a 64 by 64 grid, perched on a block cursor (class th-cursor,
 * which the logo and banners blink with CSS unless motion is reduced).
 */
export function hawk({ tile = true } = {}) {
  const { ink, amber, rust, mint, cream } = palette;
  return [
    tile ? `<rect width="64" height="64" rx="14" fill="${ink}"/>` : '',
    // tail, behind the cursor
    `<path d="M23 41 L31 44 L22 59 L14 56 Z" fill="${rust}"/>`,
    // cursor block (the perch)
    `<rect class="th-cursor" x="12" y="45" width="40" height="9" rx="1.5" fill="${mint}"/>`,
    // legs
    `<path d="M33 40 h3 v6 h-3 Z M39 39 h3 v7 h-3 Z" fill="${amber}"/>`,
    // body and breast
    `<path d="M33 19 L48 20 L47 31 L41 41 L30 43 L26 33 Z" fill="${amber}"/>`,
    `<path d="M41 24 L47 25 L45 33 L40 40 L37 34 Z" fill="${cream}"/>`,
    // folded wing
    `<path d="M29 21 L40 26 L36 39 L21 51 L23 35 Z" fill="${rust}"/>`,
    // head and hooked beak
    `<path d="M33 12 L44 8 L50 13 L48 21 L37 22 Z" fill="${amber}"/>`,
    `<path d="M48 12 L56 15 L53 21 L50 19 L48 20 Z" fill="${rust}"/>`,
    // brow and eye
    `<path d="M40 11 L48 12 L46 14 L41 14 Z" fill="${ink}"/>`,
    `<circle cx="44.5" cy="15.5" r="1.9" fill="${ink}"/>`,
    `<circle cx="45.1" cy="14.9" r="0.6" fill="${cream}"/>`,
  ].join('');
}

const blinkStyle = `<style>@keyframes th-blink{0%,55%{opacity:1}60%,95%{opacity:.25}100%{opacity:1}}.th-cursor{animation:th-blink 1.4s steps(1) infinite}@media (prefers-reduced-motion:reduce){.th-cursor{animation:none}}</style>`;

const mono = `ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace`;
const sans = `system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif`;

function banner(theme) {
  const dark = theme === 'dark';
  const bg = dark ? '#0b1120' : '#f7f4ee';
  const grid = dark ? '#1d2a44' : '#e5dfd3';
  const fg = dark ? '#f4f1ea' : '#121826';
  const muted = dark ? '#9fb0c8' : '#5b6474';
  const panel = dark ? '#111a2e' : '#ffffff';
  const border = dark ? '#24324f' : '#e2dccf';
  const lines = [
    ['$ ', 'node -e "console.log(detect())"', muted],
    ['', '{ isTTY: true, colorLevel: 3,', fg],
    ['', '  unicode: true, hyperlinks: true,', fg],
    ['', '  columns: 120, rows: 34,', fg],
    ['', "  isCI: false, ciName: null }", fg],
  ];
  const term = lines
    .map(([p, t, c], i) => `<text x="0" y="${i * 30}" fill="${c}"><tspan fill="${palette.mint}">${p}</tspan>${t.replace(/</g, '&lt;')}</text>`)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="400" viewBox="0 0 1280 400" role="img" aria-labelledby="t">
<title id="t">ttyhawk: know what the terminal can do, in one tiny call</title>
${blinkStyle}
<defs>
<pattern id="g" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="${grid}" stroke-width="1"/></pattern>
<radialGradient id="glow" cx="0.18" cy="0.5" r="0.6"><stop offset="0" stop-color="${palette.amber}" stop-opacity="${dark ? 0.28 : 0.22}"/><stop offset="1" stop-color="${palette.amber}" stop-opacity="0"/></radialGradient>
<radialGradient id="glow2" cx="0.85" cy="0.2" r="0.5"><stop offset="0" stop-color="${palette.mint}" stop-opacity="${dark ? 0.2 : 0.18}"/><stop offset="1" stop-color="${palette.mint}" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1280" height="400" fill="${bg}"/>
<rect width="1280" height="400" fill="url(#g)"/>
<rect width="1280" height="400" fill="url(#glow)"/>
<rect width="1280" height="400" fill="url(#glow2)"/>
<g transform="translate(-8 34) scale(1.02)">${hawkScene('bh')}</g>
<text x="330" y="190" font-family="${sans}" font-size="96" font-weight="800" letter-spacing="-3" fill="${fg}">ttyhawk</text>
<text x="334" y="240" font-family="${sans}" font-size="30" fill="${muted}">Know what the terminal can do,</text>
<text x="334" y="278" font-family="${sans}" font-size="30" fill="${muted}">in one tiny call.</text>
<text x="334" y="326" font-family="${mono}" font-size="20" fill="${palette.rust}">color / unicode / hyperlinks / size / CI</text>
<g transform="translate(800 110)">
<rect x="0" y="0" width="420" height="200" rx="16" fill="${panel}" stroke="${border}"/>
<circle cx="24" cy="22" r="6" fill="#ff6b5b"/><circle cx="44" cy="22" r="6" fill="#ffc244"/><circle cx="64" cy="22" r="6" fill="${palette.mint}"/>
<g transform="translate(22 72)" font-family="${mono}" font-size="17">${term}</g>
</g>
</svg>
`;
}

function og() {
  const fg = '#f4f1ea';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-labelledby="t">
<title id="t">ttyhawk: terminal capability detection for Node, Bun and Deno</title>
<defs>
<pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#1d2a44" stroke-width="1"/></pattern>
<radialGradient id="a" cx="0.25" cy="0.4" r="0.6"><stop offset="0" stop-color="${palette.amber}" stop-opacity="0.32"/><stop offset="1" stop-color="${palette.amber}" stop-opacity="0"/></radialGradient>
<radialGradient id="b" cx="0.9" cy="0.9" r="0.6"><stop offset="0" stop-color="${palette.mint}" stop-opacity="0.22"/><stop offset="1" stop-color="${palette.mint}" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1200" height="630" fill="#0b1120"/>
<rect width="1200" height="630" fill="url(#g)"/>
<rect width="1200" height="630" fill="url(#a)"/>
<rect width="1200" height="630" fill="url(#b)"/>
<g transform="translate(40 90) scale(1.38)">${hawkScene('oh')}</g>
<text x="460" y="280" font-family="${sans}" font-size="118" font-weight="800" letter-spacing="-4" fill="${fg}">ttyhawk</text>
<text x="464" y="350" font-family="${sans}" font-size="36" fill="#9fb0c8">Know what the terminal can do,</text>
<text x="464" y="396" font-family="${sans}" font-size="36" fill="#9fb0c8">in one tiny call.</text>
<text x="464" y="470" font-family="${mono}" font-size="28" fill="${palette.mint}">npm i ttyhawk</text>
</svg>
`;
}

const logo = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" role="img" aria-labelledby="t">
<title id="t">ttyhawk logo: a hawk perched on a terminal cursor</title>
${blinkStyle}
${hawk()}
</svg>
`;

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${hawk()}</svg>
`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(new URL('assets/logo.svg', root), logo);
  writeFileSync(new URL('assets/banner-light.svg', root), banner('light'));
  writeFileSync(new URL('assets/banner-dark.svg', root), banner('dark'));
  writeFileSync(new URL('docs/og.svg', root), og());
  writeFileSync(new URL('docs/favicon.svg', root), favicon);
  console.log('assets written');
}
