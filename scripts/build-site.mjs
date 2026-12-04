// Builds the website: docs/index.html (English) and docs/<lang>/index.html
// from site/template.html, site/i18n/*.json and the library source, which is
// minified and inlined so the playground always runs the current code.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { minify } from './minify.mjs';
import { hawk } from './build-assets.mjs';
import { hawkScene, hawkFlying, spots, lostScene } from './illustrations.mjs';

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
const MARK = { y: ['yes', 'check'], n: ['no', 'x'], p: ['part', null], '-': ['na', null] };

function mark(c, t) {
  const [cls, icon] = MARK[c];
  const label = { y: t.matrixYes, n: t.matrixNo, p: t.matrixPartial, '-': t.matrixNa }[c];
  const inner = icon ? icons[icon] : c === 'p' ? '~' : '&middot;';
  return `<span class="mk ${cls}" role="img" aria-label="${esc(label)}">${inner}</span>`;
}

/* ---------- page assembly ---------- */

const svgLogo = `<svg viewBox="0 0 64 64" width="36" height="36" aria-hidden="true" focusable="false">${hawk()}</svg>`;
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
    logo: svgLogo,
    heroHawk: hawkScene('hh'),
    whyHawk: hawkScene('wh', { glow: false }),
    flyHawk: hawkFlying('fh'),
    spotColor: spots.color('sc'),
    spotUnicode: spots.unicode('su'),
    spotLink: spots.link('sl'),
    spotCi: spots.ci('sci'),
    spotRuntimes: spots.runtimes('sr'),
    spotSize: spots.size('ss'),
    sizeGzip: SIZE.gzip,
    sizeGzipNum: SIZE.gzip.replace(/[^\d.]/g, ''),
    sizeBrotli: SIZE.brotli,
    testCount: String(testCount),
    codeQuick: numbered(CODE.quick),
    codeTest: numbered(CODE.test),
    codeCli: numbered(CODE.cli),
    codeNode: numbered(CODE.node),
    codeBridge: highlight(BRIDGE).slice(5, -6),
    benchBars: benchBars(),
    matrixRows: Object.entries(MATRIX).map(([k, cells]) => `<tr><th scope="row">${esc(t[k])}</th>${[...cells].map((c, i) => `<td${i === 0 ? ' class="us"' : ''}>${mark(c, t)}</td>`).join('')}</tr>`).join(''),
    matrixLegend: ['y', 'n', 'p', '-'].map((c) => `<span>${mark(c, t)}${esc({ y: t.matrixYes, n: t.matrixNo, p: t.matrixPartial, '-': t.matrixNa }[c])}</span>`).join(''),
    diffRows: compare.rows.map((r) => `<tr><td><code>${esc(r.label)}</code></td><td>${esc(r.name)}</td><td><code>${esc(r.theirs)}</code></td><td class="tag-ours"><code>${esc(r.ours)}</code></td></tr>`).join(''),
    diffNote: esc(`${compare.scenarios} scenarios, ${Object.entries(compare.versions).map(([k, v]) => `${k} ${v}`).join(', ')}, Node ${compare.node}`),
    faqItems: [1, 2, 3, 4, 5].map((n, i) => `<div class="faq-item glass reveal"><h3 style="margin:0"><button type="button" class="faq-q" id="faq-q${n}" aria-controls="faq-a${n}" :aria-expanded="String(open === ${i})" @click="flip(${i})"><span>${esc(t['q' + n])}</span><span class="ico chev">${icons['chevron-down']}</span></button></h3><div class="faq-a" id="faq-a${n}" role="region" aria-labelledby="faq-q${n}" v-show="open === ${i}">${esc(t['a' + n])}</div></div>`).join('\n'),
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
<script>try { var th = localStorage.getItem('ttyhawk-theme'); if (th === 'dark' || th === 'light') document.documentElement.setAttribute('data-theme', th); } catch (e) {}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,800&family=Inter:wght@400;600&display=swap">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/monsooncss@0.2.0/dist/monsoon.min.css">
<style>
:root { color-scheme: light; --bg: #f8f5ef; --ink: #131926; --muted: #556070; --glow: rgba(246, 168, 35, .45); --il-ink: #1b2232; --il-card: #ffffff; --il-muted: #8b93a5; --il-line: rgba(19, 25, 38, .15); --il-shadow: rgba(80, 50, 10, .28); --font-mono: ui-monospace, Menlo, Consolas, monospace; }
:root[data-theme=dark] { color-scheme: dark; --bg: #080d18; --ink: #eef1f7; --muted: #9ca8be; --glow: rgba(246, 168, 35, .28); --il-ink: #e6e9f0; --il-card: #142036; --il-muted: #7d8aa3; --il-line: rgba(255, 255, 255, .16); --il-shadow: rgba(0, 0, 0, .65); }
@media (prefers-color-scheme: dark) { :root:not([data-theme=light]) { color-scheme: dark; --bg: #080d18; --ink: #eef1f7; --muted: #9ca8be; --glow: rgba(246, 168, 35, .28); --il-ink: #e6e9f0; --il-card: #142036; --il-muted: #7d8aa3; --il-line: rgba(255, 255, 255, .16); --il-shadow: rgba(0, 0, 0, .65); } }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: radial-gradient(700px 420px at 50% 20%, var(--glow), transparent 65%), var(--bg); color: var(--ink); font-family: Inter, system-ui, sans-serif; overflow-x: hidden; }
.box { text-align: center; padding: 2rem 1.25rem; max-width: 34rem; }
.box svg { width: min(360px, 90vw); height: auto; }
h1 { font-family: 'Bricolage Grotesque', Inter, sans-serif; font-weight: 800; font-size: clamp(2rem, 6vw, 3rem); letter-spacing: -0.04em; margin: .5rem 0 0; text-wrap: balance; }
p { color: var(--muted); margin: .8rem 0 1.8rem; }
a.home { display: inline-flex; align-items: center; height: 50px; padding: 0 1.4rem; border-radius: 15px; text-decoration: none; font-weight: 600; color: #1d0c02; background: linear-gradient(135deg, #ffc65a, #f6a823 35%, #e07a26); box-shadow: 0 14px 34px -12px rgba(196, 80, 27, .75); }
a.home:focus-visible { outline: 2.5px solid #34e3a4; outline-offset: 3px; }
.th-cursor { animation: b 1.2s steps(1) infinite; } @keyframes b { 50% { opacity: .3; } }
@media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
</style>
</head>
<body>
<main class="box">
<svg viewBox="0 0 320 220" width="320" height="220" aria-hidden="true">${lostScene('ls')}</svg>
<h1>${esc(t.notFoundTitle)}</h1>
<p>${esc(t.notFoundBody)}</p>
<a class="home" href="/ttyhawk/">${esc(t.notFoundBack)}</a>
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
