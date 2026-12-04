// Art for the retro terminal identity of the website and the brand assets.
// One pixel bitmap draws the hawk everywhere: as SVG pixels (logo, social
// card, banners) and as ASCII text (the boot screen). Spot drawings are
// single stroke vector lines, like a vector display, in currentColor so they
// take the phosphor or ink color of the current theme.

// Legend: . empty, o outline, a body, b chest, s chest bars, r wing, w eye,
// e pupil, y cere, k beak, t talon, g cursor block. 24 columns by 26 rows.
export const HAWK = [
  '........................',
  '..........oooooo........',
  '........ooaaaaaaoo......',
  '.......oaaaaaaaaaaoo....',
  '......oaaaaaaaaaaaaao...',
  '......oaaaaaaaoooooaoo..',
  '.....oaaaaaaaaawweaykk..',
  '.....oaaaaaaoooooaaykkk.',
  '.....oaabbbaaaaaaaokkok.',
  '....orabbbbbbaaaaao.kk..',
  '....orrbbsbbbbaaao......',
  '...orrrbbbbsbbbao.......',
  '...orrrrbsbbbbsbo.......',
  '...orrrrrbbbsbbbo.......',
  '..orrrrrrbsbbbsbo.......',
  '..orrrrrrrbbbsbbo.......',
  '..orrrrrrrrbbbbao.......',
  '..orrrrrrrrrbbaao.......',
  '...orrrrrrrrraao........',
  '...oorrrrrrrrao.........',
  '.....oorrrrrtto.tt......',
  'gggggggorrrgttggttgggggg',
  'gggggggorrrggggggggggggg',
  '.......orro.............',
  '........oo..............',
  '........................',
];

const COLORS = {
  o: '#1a1206',
  a: '#f6a823',
  b: '#ffe2a6',
  s: '#c4501b',
  r: '#b4461a',
  w: '#fffaf0',
  e: '#1a1206',
  y: '#ffcf4a',
  k: '#3a4150',
  t: '#ffcf4a',
  g: '#34e3a4',
};
// Opacity of each pixel in one color drawings, 0 leaves a hole.
const MONO = { o: 0, a: 1, b: 0.72, s: 0.4, r: 0.45, w: 0, e: 0, y: 1, k: 0.6, t: 1, g: 1 };

// Pixel hawk as SVG rects, merged per row run. `mono` paints every pixel in
// currentColor except the eye, for one color phosphor drawings.
export function pixelHawk({ mono = false, size = 1 } = {}) {
  let out = '';
  HAWK.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const c = row[x];
      let n = 1;
      while (row[x + n] === c) n++;
      if (c !== '.') {
        const fill = mono ? 'currentColor' : COLORS[c];
        const op = mono && MONO[c] < 1 ? ` opacity="${MONO[c]}"` : '';
        if (!mono || MONO[c] > 0) out += `<rect x="${x * size}" y="${y * size}" width="${n * size}" height="${size}" fill="${fill}"${op}/>`;
      }
      x += n;
    }
  });
  return out;
}

// The same bitmap as ASCII art, two characters per pixel so it keeps its
// proportions in a monospace font. Pure ASCII on purpose.
const SHADE = { o: '##', a: '@@', b: '::', s: '%%', r: '%%', w: '  ', e: '()', y: '@@', k: '##', t: '**', g: '==' };
export function asciiHawk() {
  return HAWK.slice(1, -1)
    .map((row) => [...row].map((c) => SHADE[c] || '  ').join('').replace(/\s+$/, ''))
    .join('\n');
}

const line = (d, extra = '') => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter"${extra}/>`;

// Spot drawings, viewBox 0 0 200 120.
export const spots = {
  // Four steps of color depth as dithered bars: none, 16, 256, truecolor.
  color() {
    const rows = [0, 1, 2, 3].map((lvl) => {
      const y = 14 + lvl * 26;
      const label = `<text x="8" y="${y + 13}" font-size="13" fill="currentColor" font-family="var(--font-display), monospace">${lvl}</text>`;
      const cells = lvl === 0 ? 1 : lvl === 1 ? 8 : lvl === 2 ? 24 : 72;
      const w = 160 / cells;
      let bars = '';
      for (let i = 0; i < cells; i++) {
        const t = i / Math.max(1, cells - 1);
        const hue = Math.round(30 + t * 300);
        const fill = lvl === 0 ? 'currentColor' : `hsl(${lvl === 1 ? Math.round(hue / 45) * 45 : lvl === 2 ? Math.round(hue / 15) * 15 : hue} 85% 58%)`;
        bars += `<rect x="${(28 + i * w).toFixed(2)}" y="${y}" width="${(w + 0.3).toFixed(2)}" height="16"${lvl === 0 ? ' opacity=".25"' : ''} fill="${fill}"/>`;
      }
      return label + bars;
    });
    return rows.join('') + line('M26 10V116');
  },
  // A glyph that renders next to one that turns into a box.
  unicode() {
    return (
      line('M30 20h56v80H30z') +
      line('M42 62l12 12 22-28', ' stroke-width="5"') +
      line('M114 20h56v80h-56z', ' stroke-dasharray="6 5"') +
      `<text x="142" y="76" text-anchor="middle" font-size="40" fill="currentColor" font-family="var(--font-display), monospace">?</text>` +
      `<text x="58" y="114" text-anchor="middle" font-size="11" fill="currentColor" font-family="var(--font-mono), monospace">UTF-8</text>` +
      `<text x="142" y="114" text-anchor="middle" font-size="11" fill="currentColor" font-family="var(--font-mono), monospace">LANG=C</text>`
    );
  },
  // A link under a pointer.
  link() {
    return (
      line('M16 34h168v40H16z') +
      `<text x="28" y="60" font-size="15" fill="currentColor" font-family="var(--font-mono), monospace">kwy404.github.io</text>` +
      line('M28 66h136', ' stroke-dasharray="3 3"') +
      `<path d="M150 58l0 46 11-10 8 17 8-4-8-16 15-1z" fill="currentColor"/>`
    );
  },
  // Pipeline stages, the last one spinning.
  ci() {
    const xs = [30, 76, 122, 168];
    let s = line('M30 56H168', ' stroke-dasharray="4 4"');
    xs.forEach((x, i) => {
      s += i < 2 ? `<rect x="${x - 13}" y="43" width="26" height="26" fill="currentColor"/>` + `<path d="M${x - 7} 56l5 5 9-10" fill="none" stroke="var(--screen)" stroke-width="3"/>` : line(`M${x - 13} 43h26v26h-26z`);
    });
    s += `<g class="spin" style="transform-origin:122px 56px">${line('M122 47a9 9 0 1 1 -9 9', ' stroke-width="3"')}</g>`;
    ['lint', 'test', 'build', 'ship'].forEach((t, i) => (s += `<text x="${xs[i]}" y="94" text-anchor="middle" font-size="11" fill="currentColor" font-family="var(--font-mono), monospace">${t}</text>`));
    return s;
  },
  // A window frame with dimension lines.
  size() {
    return (
      line('M40 24h120v72H40z') +
      line('M40 12h120M40 8v8M160 8v8', ' stroke-width="1.5"') +
      line('M176 24v72M172 24h8M172 96h8', ' stroke-width="1.5"') +
      `<text x="100" y="64" text-anchor="middle" font-size="18" fill="currentColor" font-family="var(--font-display), monospace">80 x 24</text>`
    );
  },
  // Four runtime sockets.
  runtimes() {
    const names = ['node', 'bun', 'deno', 'web'];
    return names
      .map((n, i) => {
        const x = 12 + (i % 2) * 96;
        const y = 12 + Math.floor(i / 2) * 52;
        return line(`M${x} ${y}h84v40h-84z`) + `<rect x="${x + 8}" y="${y + 14}" width="12" height="12" fill="currentColor"/>` + `<text x="${x + 30}" y="${y + 25}" font-size="14" fill="currentColor" font-family="var(--font-mono), monospace">${n}</text>`;
      })
      .join('');
  },
};

// Character art for the boot screen: two characters per pixel, each run in a
// span with a shade class, so CSS gives it phosphor brightness or ink tone.
const CHARS = { o: '##', a: '@@', b: '::', s: '%%', r: '%%', w: '  ', e: '  ', y: '@@', k: '##', t: '**', g: '==' };
export function ansiHawk() {
  return HAWK.slice(1, -1)
    .map((row) => {
      let out = '';
      let x = 0;
      while (x < row.length) {
        const c = row[x];
        let n = 1;
        while (row[x + n] === c) n++;
        out += c === '.' ? ' '.repeat(2 * n) : `<span class="px-${c}">${(CHARS[c] || '  ').repeat(n)}</span>`;
        x += n;
      }
      return out.replace(/\s+$/, '');
    })
    .join('\n');
}
