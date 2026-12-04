// Builds the website: docs/index.html (English) and docs/<lang>/index.html
// from site/template.html, site/i18n/*.json and the library source, which is
// minified and inlined so the playground always runs the current code.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { minify } from './minify.mjs';
import { pixelHawk, ansiHawk, spots } from './crt-art.mjs';
import { detect } from '../src/index.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const json = (p) => JSON.parse(read(p));

const SITE = 'https://kwy404.github.io/ttyhawk/';
const LANGS = ['en', 'pt', 'es', 'ja'];
const LOCALES = { en: 'en_US', pt: 'pt_BR', es: 'es_ES', ja: 'ja_JP' };
// Measured with terser 5.51 and zlib, see the Size section of the README.
const SIZE = { gzip: '2.6 kB', brotli: '2.4 kB' };

const pkg = json('package.json');
const icons = json('site/icons.json');
const bench = json('site/bench.json');
const compare = json('site/compare.json');
const template = read('site/template.html');
const app = read('site/app.js');
const lib = minify(read('src/index.js'));
const testCount = readdirSync(new URL('test/', root))
  .filter((f) => f.endsWith('.test.js'))
  .reduce((n, f) => n + (read('test/' + f).match(/^test\(/gm) || []).length, 0);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ---------- hand rolled JavaScript highlighter ---------- */

const KEYWORDS = new Set(['import', 'from', 'export', 'const', 'let', 'var', 'function', 'return', 'if', 'else', 'new', 'await', 'async', 'true', 'false', 'null', 'undefined', 'typeof']);

export function highlight(code) {
  let out = '';
  let i = 0;
  const span = (cls, text) => `<span class="${cls}">${esc(text)}</span>`;
  while (i < code.length) {
    const rest = code.slice(i);
    let m;
    if ((m = /^\/\/[^\n]*/.exec(rest)) || (m = /^#![^\n]*/.exec(rest))) out += span('c', m[0]);
    else if ((m = /^(['"])(?:\\.|(?!\1)[^\\\n])*\1/.exec(rest)) || (m = /^`(?:\\.|[^\\`])*`/.exec(rest))) out += span('s', m[0]);
    else if ((m = /^\d+(?:\.\d+)?/.exec(rest))) out += span('n', m[0]);
    else if ((m = /^[A-Za-z_$][\w$]*/.exec(rest))) {
      const word = m[0];
      const next = code.slice(i + word.length).match(/^\s*\(/);
      if (KEYWORDS.has(word)) out += span('kw', word);
      else if (next) out += span('f', word);
      else if (/^\s*:/.test(code.slice(i + word.length)) && /[{,]\s*$/.test(code.slice(0, i))) out += span('k', word);
      else out += esc(word);
    } else if ((m = /^[{}()[\];,.:=>?!&|+*\-/<]+/.exec(rest))) out += span('pu', m[0]);
    else m = [code[i]], (out += esc(code[i]));
    i += m[0].length;
  }
  return `<pre>${out}</pre>`;
}

// Same highlighter, one line at a time, with line numbers drawn by CSS.
function numbered(code) {
  const lines = code.split('\n').map((l, i) => `<span class="ln" data-n="${i + 1}">${highlight(l).slice(5, -6)}</span>`);
  return `<pre>${lines.join('')}</pre>`;
}

const CODE = {
  quick: `import { detect, colorLevel } from 'ttyhawk';

const caps = detect(process.stderr);
// { isTTY: true, colorLevel: 3, unicode: true, hyperlinks: true,
//   columns: 120, rows: 34, isCI: false, ciName: null }

const tick = caps.unicode ? '\\u2714' : 'v';
if (colorLevel(process.stderr) >= 2) {
  // 256 colors or more: use the richer palette
}`,
  test: `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detect } from 'ttyhawk';

test('respects NO_COLOR', () => {
  const caps = detect(null, {
    env: { TERM: 'xterm-256color', NO_COLOR: '1' },
    platform: 'linux',
    isTTY: true,
  });
  assert.equal(caps.colorLevel, 0);
});`,
  cli: `#!/usr/bin/env node
import { colorLevel, supportsHyperlinks } from 'ttyhawk';

// Only the CLI entry point opts in to --color and --no-color.
const level = colorLevel(process.stdout, { argv: true });
const links = supportsHyperlinks(process.stdout, { argv: true });

const link = (text, url) =>
  links ? \`\\x1b]8;;\${url}\\x07\${text}\\x1b]8;;\\x07\` : \`\${text} (\${url})\`;`,
  node: `import { colorLevel, toColorDepth, fromColorDepth } from 'ttyhawk';

toColorDepth(colorLevel(process.stdout, { isTTY: true })); // 24
// same scale as process.stdout.getColorDepth()

fromColorDepth(8); // 2`,
};

const BRIDGE = `toColorDepth(colorLevel(stream)); // 1, 4, 8 or 24
fromColorDepth(stream.getColorDepth()); // 0 to 3`;

/* ---------- benchmark bars, animated by CSS when they scroll in ---------- */

function benchBars() {
  const groups = [];
  for (const row of bench) {
    let g = groups.find((x) => x.name === row.group);
    if (!g) groups.push((g = { name: row.group, rows: [] }));
    g.rows.push(row);
  }
  return groups
    .map((g) => {
      const max = Math.max(...g.rows.map((r) => r.opsPerSec));
      const rows = g.rows
        .map((r) => {
          const ours = r.label.startsWith('ttyhawk');
          const w = Math.max(1.5, (r.opsPerSec / max) * 100).toFixed(1);
          return `<div class="brow${ours ? ' ours' : ''}"><span class="name" title="${esc(r.label)}">${esc(r.label)}</span><span class="track"><span class="fill" style="--w:${w}%"></span></span><span class="val">${Math.round(r.opsPerSec).toLocaleString('en-US')}</span></div>`;
        })
        .join('');
      return `<div class="bgroup"><h3>${esc(g.name)}</h3>${rows}</div>`;
    })
    .join('');
}

/* ---------- comparison matrix ---------- */

// Verified against each package's source: y yes, n no, p partial, - not covered.
const MATRIX = {
  m1: 'yy---',
  m2: 'yn---',
  m3: 'yn---',
  m4: 'y-y--',
  m5: 'y--y-',
  m6: 'y---y',
  m7: 'ynnnn',
  m8: 'yp-n-',
  m9: 'yyyny',
};
// ASCII marks, read out by their label.
const MARK = { y: ['yes', '[x]'], n: ['no', '[ ]'], p: ['part', '[~]'], '-': ['na', ' . '] };

function mark(c, t) {
  const [cls, text] = MARK[c];
  const label = { y: t.matrixYes, n: t.matrixNo, p: t.matrixPartial, '-': t.matrixNa }[c];
  return `<span class="mk ${cls}" role="img" aria-label="${esc(label)}" data-t="${text}"></span>`;
}

/* ---------- boot screen, pipe and feature browser ---------- */

const dots = (label, width) => label + ' ' + '.'.repeat(Math.max(3, width - label.length - 1)) + ' ';
const BOOT_ENV = { TERM: 'xterm-256color', COLORTERM: 'truecolor', TERM_PROGRAM: 'iTerm.app', TERM_PROGRAM_VERSION: '3.5.4', LANG: 'en_US.UTF-8' };
const LEVELS = ['no color', '16 colors', '256 colors', 'truecolor'];

function bootLines(t) {
  const caps = detect(null, { env: BOOT_ENV, platform: 'darwin', isTTY: true });
  const ok = '<span class="ok">[ OK ]</span>';
  const row = (k, v) => `  ${dots(k, 14)}<span class="v">${esc(v)}</span>${' '.repeat(Math.max(2, 13 - String(v).length))}${ok}`;
  const lines = [
    `TTYHAWK ${pkg.version}  (C) kwy404, MIT`,
    `${esc(dots(t.bootSelfTest, 16))}<span class="v">${SIZE.gzip}, 0 deps</span>  ${ok}`,
    `${esc(t.bootProbe)}:`,
    `  TERM=${BOOT_ENV.TERM} COLORTERM=${BOOT_ENV.COLORTERM}`,
    row('colorLevel', `${caps.colorLevel} ${LEVELS[caps.colorLevel]}`),
    row('unicode', String(caps.unicode)),
    row('hyperlinks', String(caps.hyperlinks)),
    row('isCI', String(caps.isCI)),
    row('size', `${caps.columns} x ${caps.rows}`),
    `<span class="ok">${esc(t.bootReady)}</span>`,
  ];
  return lines.map((l) => `<span class="bl">${l}</span>`).join('\n');
}

function pipeArt(t) {
  const pick = ['NO_COLOR=1', 'FORCE_COLOR=yes, no TTY', 'LANG=en_US.ISO-8859-1', 'Netlify build'];
  const rows = pick.map((label) => compare.rows.find((r) => r.label === label && r.name !== 'ci-info name')).filter(Boolean);
  const pad = (s, n) => esc(s) + ' '.repeat(Math.max(1, n - s.length));
  let out = `<b>$ ${esc(t.pipeTitle)}</b>\n\n`;
  for (const r of rows) out += `  ${pad(r.name, 22)}${pad(r.label, 25)}<span class="x">${esc(r.theirs)}</span>\n`;
  out += `\n<b>$ ttyhawk</b>\n\n`;
  for (const r of rows) out += `  ${pad('detect()', 22)}${pad(r.label, 25)}<span class="v">${esc(r.ours)}</span>\n`;
  out += `\n  <span class="v">= ${esc(t.pipeOurs)}</span>`;
  return out;
}

const FEATURES = [
  ['f1', 'colorLevel()', () => spots.color()],
  ['f3', 'supportsUnicode()', () => spots.unicode()],
  ['f4', 'supportsHyperlinks()', () => spots.link()],
  ['f5', 'isCI(), ciName()', () => spots.ci()],
  ['f2', 'NO_COLOR', null],
  ['f6', 'terminalSize()', () => spots.size()],
  ['f7', 'node bun deno', () => spots.runtimes()],
  ['f8', 'toColorDepth()', null],
];

function featTabs(t) {
  return FEATURES.map(([k, fn], i) => `<button type="button" role="tab" id="ft-${i}" aria-controls="fp-${i}" :aria-selected="String(sel === ${i})" :tabindex="sel === ${i} ? 0 : -1" @click="pick(${i})"><span class="n">0${i + 1}</span><span>${esc(t[k + 'Title'])}</span><span class="sz">${esc(fn)}</span></button>`).join('');
}

function featPanels(t) {
  return FEATURES.map(([k, , art], i) => {
    let body = art ? `<svg viewBox="0 0 200 120" width="200" height="120" aria-hidden="true">${art()}</svg>` : '';
    if (k === 'f2') body = `<div class="chips">${['NO_COLOR', 'FORCE_COLOR=0..3', 'CLICOLOR', 'CLICOLOR_FORCE', 'FORCE_HYPERLINK', '--no-color', '--color=256'].map((c) => `<span class="chip">${c}</span>`).join('')}</div>`;
    if (k === 'f8') body = `<pre class="mini-code">${highlight(BRIDGE).slice(5, -6)}</pre>`;
    return `<div class="fm-pane" role="tabpanel" id="fp-${i}" aria-labelledby="ft-${i}" v-show="sel === ${i}" tabindex="0"><h3>${esc(t[k + 'Title'])}</h3><p>${esc(t[k + 'Body'])}</p><div class="art" v-pre>${body}</div></div>`;
  }).join('');
}

const SYNOPSIS = `import { detect, colorLevel, supportsUnicode, supportsHyperlinks,
  isCI, ciName, terminalSize, toColorDepth, fromColorDepth } from 'ttyhawk';

detect(stream, { env, argv, platform, osRelease, isTTY });
// { isTTY, colorLevel, unicode, hyperlinks, columns, rows, isCI, ciName }`;

/* ---------- page assembly ---------- */

const LASTMOD = new Date().toISOString().slice(0, 10);

function page(lang) {
  const t = json(`site/i18n/${lang}.json`);
  const base = lang === 'en' ? './' : '../';
  const canonical = SITE + (lang === 'en' ? '' : lang + '/');
  const href = (l) => (l === lang ? './' : lang === 'en' ? `${l}/` : l === 'en' ? '../' : `../${l}/`);
  const names = Object.fromEntries(LANGS.map((l) => [l, json(`site/i18n/${l}.json`).langName]));

  const raw = {
    base,
    home: base,
    canonical,
    ogLocale: LOCALES[lang],
    alternates: [...LANGS.map((l) => `<link rel="alternate" hreflang="${l === 'pt' ? 'pt-BR' : l}" href="${SITE}${l === 'en' ? '' : l + '/'}">`), `<link rel="alternate" hreflang="x-default" href="${SITE}">`].join('\n'),
    jsonld: JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'SoftwareSourceCode',
          name: 'ttyhawk',
          description: t.metaDescription,
          url: canonical,
          codeRepository: 'https://github.com/kwy404/ttyhawk',
          programmingLanguage: 'JavaScript',
          runtimePlatform: ['Node.js', 'Bun', 'Deno'],
          license: 'https://opensource.org/licenses/MIT',
          version: pkg.version,
          inLanguage: lang === 'pt' ? 'pt-BR' : lang,
          author: { '@type': 'Person', name: 'Alexandre Kohler', url: 'https://github.com/kwy404' },
        },
        {
          '@type': 'FAQPage',
          inLanguage: lang === 'pt' ? 'pt-BR' : lang,
          mainEntity: [1, 2, 3, 4, 5].map((n) => ({ '@type': 'Question', name: t['q' + n], acceptedAnswer: { '@type': 'Answer', text: t['a' + n] } })),
        },
        ...(lang === 'en'
          ? []
          : [
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: 'ttyhawk', item: SITE },
                  { '@type': 'ListItem', position: 2, name: t.langName, item: canonical },
                ],
              },
            ]),
      ],
    }).replace(/</g, '\\u003c'),
    redirect:
      lang === 'en'
        ? `try { var c = localStorage.getItem('ttyhawk-lang'); var l = c || (navigator.language || '').slice(0, 2).toLowerCase(); if (['pt', 'es', 'ja'].indexOf(l) !== -1 && (c || !sessionStorage.getItem('ttyhawk-seen'))) { location.replace(l + '/'); } sessionStorage.setItem('ttyhawk-seen', '1'); } catch (e) {}`
        : '',
    langShort: lang.toUpperCase(),
    langItems: LANGS.map((l) => `<li role="none"><a role="menuitem" class="opt" tabindex="-1" href="${href(l)}" hreflang="${l}" lang="${l}"${l === lang ? ' aria-current="page"' : ''} @click="remember('${l}')"><span>${esc(names[l])}</span><span class="ico tick">${icons.check}</span></a></li>`).join(''),
    logoMono: pixelHawk({ mono: true }),
    ansiHawk: ansiHawk(),
    bootLines: bootLines(t),
    pipeArt: pipeArt(t),
    featTabs: featTabs(t),
    featPanels: featPanels(t),
    synopsis: highlight(SYNOPSIS).slice(5, -6),
    spotSize: spots.size(),
    sizeGzip: SIZE.gzip,
    sizeGzipNum: SIZE.gzip.replace(/[^\d.]/g, ''),
    sizeBrotli: SIZE.brotli,
    testCount: String(testCount),
    codeQuick: numbered(CODE.quick),
    codeTest: numbered(CODE.test),
    codeCli: numbered(CODE.cli),
    codeNode: numbered(CODE.node),
    benchBars: benchBars(),
    matrixRows: Object.entries(MATRIX).map(([k, cells]) => `<tr><th scope="row">${esc(t[k])}</th>${[...cells].map((c, i) => `<td${i === 0 ? ' class="us"' : ''}>${mark(c, t)}</td>`).join('')}</tr>`).join(''),
    matrixLegend: ['y', 'n', 'p', '-'].map((c) => `<span>${mark(c, t)}${esc({ y: t.matrixYes, n: t.matrixNo, p: t.matrixPartial, '-': t.matrixNa }[c])}</span>`).join(''),
    diffRows: compare.rows.map((r) => `<tr><td><code>${esc(r.label)}</code></td><td>${esc(r.name)}</td><td><code>${esc(r.theirs)}</code></td><td class="tag-ours"><code>${esc(r.ours)}</code></td></tr>`).join(''),
    diffNote: esc(`${compare.scenarios} scenarios, ${Object.entries(compare.versions).map(([k, v]) => `${k} ${v}`).join(', ')}, Node ${compare.node}`),
    faqItems: [1, 2, 3, 4, 5].map((n, i) => `<div class="faq-item reveal"><h3 style="margin:0"><button type="button" class="faq-q" id="faq-q${n}" aria-controls="faq-a${n}" :aria-expanded="String(open === ${i})" @click="flip(${i})"><span>${esc(t['q' + n])}</span><span class="ico chev">${icons['chevron-down']}</span></button></h3><div class="faq-a" id="faq-a${n}" role="region" aria-labelledby="faq-q${n}" v-show="open === ${i}">${esc(t['a' + n])}</div></div>`).join('\n'),
    version: pkg.version,
    lib,
    jsStrings: JSON.stringify(t).replace(/</g, '\\u003c'),
    app,
  };

  let html = template.replace(/\[\[(raw|icon):([\w-]+)\]\]|\[\[(\w+)\]\]/g, (whole, kind, name, key) => {
    if (kind === 'raw') {
      if (!(name in raw)) throw new Error(`build-site: unknown raw block ${name}`);
      return raw[name];
    }
    if (kind === 'icon') {
      if (!icons[name]) throw new Error(`build-site: unknown icon ${name}`);
      return icons[name];
    }
    if (!(key in t)) throw new Error(`build-site: missing string ${key} in ${lang}.json`);
    return esc(t[key]);
  });
  if (/\[\[[\w:-]+\]\]/.test(html)) throw new Error('build-site: unreplaced placeholder');
  return html;
}

function notFound() {
  const t = json('site/i18n/en.json');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.notFoundTitle)} | ttyhawk</title>
<meta name="robots" content="noindex">
<link rel="icon" type="image/svg+xml" href="/ttyhawk/favicon.svg">
<script>try { var th = localStorage.getItem('ttyhawk-theme'); if (th === 'dark' || th === 'light') document.documentElement.setAttribute('data-theme', th); if (localStorage.getItem('ttyhawk-phosphor') === 'green') document.documentElement.setAttribute('data-phosphor', 'green'); } catch (e) {}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Courier+Prime&family=Martian+Mono&family=VT323&display=swap">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/monsooncss@0.2.0/dist/monsoon.min.css">
<style>
:root { color-scheme: light; --bg: #fbf9f1; --fg: #1f2430; --hi: #000; --dim: #4b5262; --glow: transparent; --font: 'Courier Prime', 'Courier New', monospace; }
:root[data-theme=dark] { color-scheme: dark; --bg: #0e0a04; --fg: #ffb52e; --hi: #ffd98a; --dim: #c88f2c; --glow: rgba(255, 170, 40, .5); --font: 'Martian Mono', monospace; }
:root[data-theme=dark][data-phosphor=green] { --bg: #050e08; --fg: #4dff8a; --hi: #c4ffd8; --dim: #39c46b; --glow: rgba(60, 255, 130, .45); }
@media (prefers-color-scheme: dark) {
  :root:not([data-theme=light]) { color-scheme: dark; --bg: #0e0a04; --fg: #ffb52e; --hi: #ffd98a; --dim: #c88f2c; --glow: rgba(255, 170, 40, .5); --font: 'Martian Mono', monospace; }
  :root:not([data-theme=light])[data-phosphor=green] { --bg: #050e08; --fg: #4dff8a; --hi: #c4ffd8; --dim: #39c46b; --glow: rgba(60, 255, 130, .45); }
}
:root { color-scheme: only light !important; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { color-scheme: only dark !important; } }
:root[data-theme="light"] { color-scheme: only light !important; }
:root[data-theme="dark"] { color-scheme: only dark !important; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: var(--bg); color: var(--fg); font-family: var(--font); text-shadow: 0 0 6px var(--glow); overflow-x: hidden; }
.box { padding: 2rem 1.25rem; max-width: 40rem; }
svg { width: 120px; height: auto; color: var(--fg); filter: drop-shadow(0 0 8px var(--glow)); }
h1 { font-family: VT323, monospace; font-weight: 400; font-size: clamp(3rem, 10vw, 5.5rem); line-height: .9; margin: 1rem 0 .6rem; color: var(--hi); }
pre { font: inherit; color: var(--dim); white-space: pre-wrap; margin: 0 0 1.6rem; }
a { display: inline-block; padding: .6rem 1rem; background: var(--fg); color: var(--bg); text-decoration: none; text-shadow: none; }
a:focus-visible { outline: 2px solid var(--hi); outline-offset: 3px; }
.cur { display: inline-block; width: .5em; height: .8em; background: currentColor; animation: b 1.1s steps(1) infinite; }
@keyframes b { 50% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
</style>
</head>
<body>
<main class="box">
<svg viewBox="0 0 24 26" width="120" height="130" shape-rendering="crispEdges" aria-hidden="true">${pixelHawk({ mono: true })}</svg>
<h1>404 ${esc(t.notFoundTitle)}<span class="cur" aria-hidden="true"></span></h1>
<pre>$ cat /ttyhawk/missing-page
${esc(t.notFoundBody)}</pre>
<a href="/ttyhawk/">${esc(t.notFoundBack)}</a>
</main>
</body>
</html>
`;
}

const out = (p, s) => {
  mkdirSync(new URL(p.replace(/[^/]+$/, ''), new URL('docs/', root)), { recursive: true });
  writeFileSync(new URL('docs/' + p, root), s);
};

for (const lang of LANGS) out(lang === 'en' ? 'index.html' : `${lang}/index.html`, page(lang));
out('404.html', notFound());
out('.nojekyll', '');
out('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
out(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${LANGS.map((l) => `  <url>
    <loc>${SITE}${l === 'en' ? '' : l + '/'}</loc>
    <lastmod>${LASTMOD}</lastmod>
${LANGS.map((a) => `    <xhtml:link rel="alternate" hreflang="${a === 'pt' ? 'pt-BR' : a}" href="${SITE}${a === 'en' ? '' : a + '/'}"/>`).join('\n')}
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}"/>
  </url>`).join('\n')}
</urlset>
`,
);
console.log(`docs/: ${LANGS.length} pages, ${testCount} tests counted, library ${lib.length} bytes inlined`);
