// Website islands, rendered with Voodoo.js. `detect` and `toColorDepth` come
// from the ttyhawk source inlined just above this code, and `T` holds the
// strings of the current language.
const V = window.V;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Runs after Voodoo has flushed its DOM updates (a macrotask, so it also works in background tabs).
const after = (fn) => setTimeout(fn, 0);

/* ---------- terminal presets and CI providers ---------- */

const PRESETS = [
  { id: 'iterm', label: 'iTerm2 3.5 (macOS)', platform: 'darwin', env: { TERM: 'xterm-256color', TERM_PROGRAM: 'iTerm.app', TERM_PROGRAM_VERSION: '3.5.4', COLORTERM: 'truecolor', LANG: 'en_US.UTF-8' } },
  { id: 'apple', label: 'Apple Terminal (macOS)', platform: 'darwin', env: { TERM: 'xterm-256color', TERM_PROGRAM: 'Apple_Terminal', TERM_PROGRAM_VERSION: '455', LANG: 'en_US.UTF-8' } },
  { id: 'vscode', label: 'VS Code 1.95', platform: 'linux', env: { TERM: 'xterm-256color', TERM_PROGRAM: 'vscode', TERM_PROGRAM_VERSION: '1.95.3', COLORTERM: 'truecolor' } },
  { id: 'ghostty', label: 'Ghostty 1.1', platform: 'darwin', env: { TERM: 'xterm-ghostty', TERM_PROGRAM: 'ghostty', TERM_PROGRAM_VERSION: '1.1.3', COLORTERM: 'truecolor' } },
  { id: 'wezterm', label: 'WezTerm', platform: 'linux', env: { TERM: 'xterm-256color', TERM_PROGRAM: 'WezTerm', TERM_PROGRAM_VERSION: '20240203-110809-5046fc22' } },
  { id: 'kitty', label: 'kitty', platform: 'linux', env: { TERM: 'xterm-kitty', COLORTERM: 'truecolor' } },
  { id: 'gnome', label: 'GNOME Terminal (VTE 0.76)', platform: 'linux', env: { TERM: 'xterm-256color', VTE_VERSION: '7600', COLORTERM: 'truecolor' } },
  { id: 'alacritty', label: 'Alacritty', platform: 'linux', env: { TERM: 'alacritty' } },
  { id: 'tmux', label: 'tmux', platform: 'linux', env: { TERM: 'tmux-256color', TMUX: '/tmp/tmux-1000/default,1,0' } },
  { id: 'xterm', label: 'xterm', platform: 'linux', env: { TERM: 'xterm' } },
  { id: 'linux', label: 'Linux console', platform: 'linux', env: { TERM: 'linux' } },
  { id: 'wt', label: 'Windows Terminal', platform: 'win32', osRelease: '10.0.22631', env: { WT_SESSION: '3f2a9c1e-7b1d' } },
  { id: 'conhost', label: 'Windows 10 console', platform: 'win32', osRelease: '10.0.19045', env: {} },
  { id: 'win81', label: 'Windows 8.1 console', platform: 'win32', osRelease: '6.3.9600', env: {} },
  { id: 'dumb', label: 'Emacs shell (TERM=dumb)', platform: 'linux', env: { TERM: 'dumb' } },
  { id: 'bare', label: 'No TERM at all', platform: 'linux', env: {} },
];

const CIS = [
  { id: 'none', label: T.pgNone, env: {} },
  { id: 'gha', label: 'GitHub Actions', env: { CI: 'true', GITHUB_ACTIONS: 'true' } },
  { id: 'gitlab', label: 'GitLab CI', env: { CI: 'true', GITLAB_CI: 'true' } },
  { id: 'circle', label: 'CircleCI', env: { CI: 'true', CIRCLECI: 'true' } },
  { id: 'travis', label: 'Travis CI', env: { CI: 'true', TRAVIS: 'true' } },
  { id: 'buildkite', label: 'Buildkite', env: { CI: 'true', BUILDKITE: 'true' } },
  { id: 'azure', label: 'Azure Pipelines', env: { TF_BUILD: 'True' } },
  { id: 'jenkins', label: 'Jenkins', env: { JENKINS_URL: 'https://ci.example/', BUILD_ID: '42' } },
  { id: 'teamcity', label: 'TeamCity', env: { TEAMCITY_VERSION: '2024.03' } },
  { id: 'bitbucket', label: 'Bitbucket Pipelines', env: { CI: 'true', BITBUCKET_COMMIT: 'a1b2c3d' } },
  { id: 'vercel', label: 'Vercel', env: { CI: '1', VERCEL: '1' } },
  { id: 'netlify', label: 'Netlify', env: { NETLIFY: 'true' } },
  { id: 'generic', label: 'CI=true', env: { CI: 'true' } },
];

const LISTS = { preset: PRESETS, ci: CIS };

/* ---------- color helpers for the simulated terminal ---------- */

const ANSI16 = ['#000000', '#cd3131', '#0dbc79', '#e5e510', '#2472c8', '#bc3fbc', '#11a8cd', '#e5e5e5',
  '#666666', '#f14c4c', '#23d18b', '#f5f543', '#3b8eea', '#d670d6', '#29b8db', '#ffffff'];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const near16 = (h) => {
  const [r, g, b] = rgb(h);
  let best = ANSI16[0];
  let dist = Infinity;
  for (const c of ANSI16) {
    const [x, y, z] = rgb(c);
    const d = (r - x) ** 2 + (g - y) ** 2 + (b - z) ** 2;
    if (d < dist) { dist = d; best = c; }
  }
  return best;
};
const CUBE = [0, 95, 135, 175, 215, 255];
const q256 = (h) => hex(rgb(h).map((v) => CUBE.reduce((a, c) => (Math.abs(c - v) < Math.abs(a - v) ? c : a))));
const at = (h, level) => (level === 1 ? near16(h) : level === 2 ? q256(h) : h);
const paint = (text, h, level, bold) => (level === 0 ? esc(text) : `<span style="color:${at(h, level)}${bold ? ';font-weight:700' : ''}">${esc(text)}</span>`);
const mix = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
const ramp = (t) => (t < 0.5 ? mix('#f6a823', '#c4501b', t * 2) : mix('#c4501b', '#34e3a4', (t - 0.5) * 2));

function swatches(level) {
  if (level === 0) return '';
  const n = level === 1 ? 16 : level === 2 ? 32 : 64;
  const cells = [];
  for (let i = 0; i < n; i++) cells.push(level === 1 ? ANSI16[i] : at(ramp(i / (n - 1)), level));
  return `<span class="swatches" aria-hidden="true">${cells.map((c) => `<i style="background:${c}"></i>`).join('')}</span>`;
}

function jsonLine(r) {
  const v = (x) => (typeof x === 'string' ? `<span class="s">'${esc(x)}'</span>` : `<span class="n">${esc(String(x))}</span>`);
  const keys = ['isTTY', 'colorLevel', 'unicode', 'hyperlinks', 'columns', 'rows', 'isCI', 'ciName'];
  return '<span class="pu">{</span>\n' + keys.map((k) => `  <span class="k">${k}</span><span class="pu">:</span> ${v(r[k])}`).join('<span class="pu">,</span>\n') + '\n<span class="pu">}</span>';
}

const LEVEL_NAMES = () => [T.pgLevel0, T.pgLevel1, T.pgLevel2, T.pgLevel3];

function sample(r) {
  const L = r.colorLevel;
  const u = r.unicode;
  const ok = u ? '\u2714' : 'v';
  const warn = u ? '\u26a0' : '!';
  const bad = u ? '\u2716' : 'x';
  const spin = u ? '\u280b \u2819 \u2839 \u2838 \u283c \u2834' : '| / - \\';
  const box = u ? ['\u256d\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u256e', '\u2502 ttyhawk \u2502', '\u2570\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u256f'] : ['+---------+', '| ttyhawk |', '+---------+'];
  const url = 'https://kwy404.github.io/ttyhawk/';
  const link = r.hyperlinks ? `<span class="lnk" title="${url}">${esc(T.pgDocs)}</span>` : `${esc(T.pgDocs)} (${url})`;
  const title = L >= 2 ? [...'ttyhawk'].map((ch, i) => paint(ch, ramp(i / 6), L, true)).join('') : paint('ttyhawk', '#f6a823', L, true);
  const lines = [
    `${title} ${paint(LEVEL_NAMES()[L], '#7d8aa3', L)}`,
    `${paint(ok, '#23d18b', L, true)} ${paint('128 ' + T.pgTests, '#23d18b', L)}`,
    `${paint(warn, '#f5c543', L, true)} ${paint(T.pgWarn, '#f5c543', L)}`,
    `${paint(bad, '#f14c4c', L, true)} ${paint(T.pgFail, '#f14c4c', L)}`,
    `${paint(spin, '#29b8db', L)}  <span class="c">${esc(T.pgSpinner)}</span>`,
    ...box.map((b) => paint(b, '#c4501b', L)),
    `${link}`,
  ];
  if (L === 0 && !r.isTTY) lines.push(`<span class="c">${esc(T.pgNoTty)}</span>`);
  return lines.join('\n');
}

/* ---------- islands ---------- */

const defaults = () => ({
  preset: 'iterm',
  platform: 'darwin',
  tty: true,
  ci: 'none',
  forceColor: '',
  clicolor: '',
  noColor: false,
  clicolorForce: false,
  flag: '',
  locale: '',
  extra: '',
  openList: '',
  active: 0,
});

function parseExtra(text) {
  const env = {};
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    const key = (eq === -1 ? line : line.slice(0, eq)).trim();
    if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) env[key] = eq === -1 ? '' : line.slice(eq + 1);
  }
  return env;
}

V.component('hawk-playground', {
  state: () => ({
    ...defaults(),
    presets: PRESETS,
    cis: CIS,
    platforms: ['linux', 'darwin', 'win32'],
    forceColors: [{ v: '', label: T.pgUnset }, { v: '0', label: '0' }, { v: '1', label: '1' }, { v: '2', label: '2' }, { v: '3', label: '3' }, { v: 'true', label: 'true' }],
    clicolors: [{ v: '', label: T.pgUnset }, { v: '0', label: '0' }, { v: '1', label: '1' }],
    flags: [{ v: '', label: T.pgNone }, { v: '--no-color', label: '--no-color' }, { v: '--color', label: '--color' }, { v: '--color=256', label: '=256' }, { v: '--color=16m', label: '=16m' }],
    locales: [{ v: '', label: T.pgUnset }, { v: 'en_US.UTF-8', label: 'UTF-8' }, { v: 'C', label: 'C' }, { v: 'en_US.ISO-8859-1', label: 'ISO-8859-1' }],
  }),
  computed: {
    presetObj() { return PRESETS.find((p) => p.id === this.preset) || PRESETS[0]; },
    presetLabel() { return this.presetObj.label; },
    ciLabel() { return (CIS.find((c) => c.id === this.ci) || CIS[0]).label; },
    env() {
      const env = { ...this.presetObj.env, ...(CIS.find((c) => c.id === this.ci) || CIS[0]).env };
      if (this.locale) env.LANG = this.locale;
      if (this.noColor) env.NO_COLOR = '1';
      if (this.forceColor) env.FORCE_COLOR = this.forceColor;
      if (this.clicolor) env.CLICOLOR = this.clicolor;
      if (this.clicolorForce) env.CLICOLOR_FORCE = '1';
      return { ...env, ...parseExtra(this.extra) };
    },
    options() {
      return { env: this.env, platform: this.platform, isTTY: this.tty, osRelease: this.presetObj.osRelease || '10.0.22631', argv: this.flag ? [this.flag] : false };
    },
    result() { return detect(null, this.options); },
    depth() { return toColorDepth(this.result.colorLevel); },
    hot() {
      const base = this.result;
      const same = (r) => r.colorLevel === base.colorLevel && r.unicode === base.unicode && r.hyperlinks === base.hyperlinks && r.isCI === base.isCI && r.columns === base.columns && r.rows === base.rows;
      const keys = Object.keys(this.env).filter((k) => {
        const env = { ...this.env };
        delete env[k];
        return !same(detect(null, { ...this.options, env }));
      });
      if (this.flag && !same(detect(null, { ...this.options, argv: false }))) keys.unshift(this.flag);
      return keys;
    },
    decided() { return this.hot.length ? this.hot.join(', ') : T.pgDecidedNone; },
    envHtml() {
      const hot = this.hot;
      const entries = Object.entries(this.env);
      if (!entries.length) return '<span>{}</span>';
      return entries.map(([k, v]) => `<span class="${hot.includes(k) ? 'hot' : ''}">${esc(k)}=${esc(v)}</span>`).join('');
    },
    termHtml() {
      const r = this.result;
      const cmd = this.flag ? 'node app.js ' + this.flag : 'node app.js';
      return `<pre><span class="s">$</span> ${esc(cmd)}\n${jsonLine(r)}\n\n${sample(r)}</pre>`;
    },
    badgesHtml() {
      const r = this.result;
      const b = (on, text) => `<span class="cap ${on ? 'on' : 'off'}">${esc(text)}</span>`;
      return [
        b(r.colorLevel > 0, `colorLevel ${r.colorLevel}: ${LEVEL_NAMES()[r.colorLevel]}`),
        b(r.unicode, `unicode ${r.unicode}`),
        b(r.hyperlinks, `hyperlinks ${r.hyperlinks}`),
        b(r.isCI, r.isCI ? `CI: ${r.ciName || 'generic'}` : 'isCI false'),
        b(true, `${r.columns} x ${r.rows}`),
      ].join('');
    },
    extraLines() { return Math.max(3, this.extra.split('\n').length); },
    extraRows() { return this.extraLines; },
    gutter() { return Array.from({ length: this.extraLines }, (_, i) => i + 1).join('\n'); },
    extraHtml() {
      return this.extra.split('\n').map((line) => {
        if (line.trim().startsWith('#')) return `<span class="c">${esc(line)}</span>`;
        const eq = line.indexOf('=');
        if (eq === -1) return `<span class="k">${esc(line)}</span>`;
        return `<span class="k">${esc(line.slice(0, eq))}</span><span class="pu">=</span><span class="s">${esc(line.slice(eq + 1))}</span>`;
      }).join('\n') + '\n';
    },
  },
  methods: {
    reset() { Object.assign(this, defaults()); },
    toggleList(name) {
      if (this.openList === name) return this.closeList(name);
      const list = LISTS[name];
      this.active = Math.max(0, list.findIndex((o) => o.id === this[name]));
      this.openList = name;
    },
    closeList(name) { if (this.openList === name) this.openList = ''; },
    pick(name, i) {
      const item = LISTS[name][i];
      this[name] = item.id;
      if (name === 'preset') this.platform = item.platform;
      this.openList = '';
      after(() => { const btn = document.querySelector(`[aria-controls="lb-${name}-list"]`); if (btn) btn.focus(); });
    },
    listKey(e, name) {
      const list = LISTS[name];
      const open = this.openList === name;
      const k = e.key;
      if (!open) {
        if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'Enter' || k === ' ') { e.preventDefault(); this.toggleList(name); }
        return;
      }
      if (k === 'ArrowDown') { e.preventDefault(); this.active = Math.min(list.length - 1, this.active + 1); }
      else if (k === 'ArrowUp') { e.preventDefault(); this.active = Math.max(0, this.active - 1); }
      else if (k === 'Home') { e.preventDefault(); this.active = 0; }
      else if (k === 'End') { e.preventDefault(); this.active = list.length - 1; }
      else if (k === 'Enter' || k === ' ') { e.preventDefault(); this.pick(name, this.active); return; }
      else if (k === 'Escape' || k === 'Tab') { this.openList = ''; return; }
      else if (k.length === 1) {
        const from = (this.active + 1) % list.length;
        const order = [...list.slice(from), ...list.slice(0, from)];
        const hit = order.find((o) => o.label.toLowerCase().startsWith(k.toLowerCase()));
        if (hit) this.active = list.indexOf(hit);
      }
      after(() => { const el = document.getElementById(`opt-${name}-${this.active}`); if (el) el.scrollIntoView({ block: 'nearest' }); });
    },
    segKey(e, field) {
      const source = { platform: this.platforms, forceColor: this.forceColors, clicolor: this.clicolors, flag: this.flags, locale: this.locales }[field];
      const values = source.map((o) => (typeof o === 'string' ? o : o.v));
      let i = values.indexOf(this[field]);
      const k = e.key;
      if (k === 'ArrowRight' || k === 'ArrowDown') i = (i + 1) % values.length;
      else if (k === 'ArrowLeft' || k === 'ArrowUp') i = (i - 1 + values.length) % values.length;
      else if (k === 'Home') i = 0;
      else if (k === 'End') i = values.length - 1;
      else return;
      e.preventDefault();
      this[field] = values[i];
      const group = e.currentTarget;
      after(() => { const el = group.querySelector('[aria-checked="true"]'); if (el) el.focus(); });
    },
  },
});

V.component('copy-button', {
  state: () => ({ copied: false }),
  methods: {
    copy() {
      const done = () => { this.copied = true; setTimeout(() => { this.copied = false; }, 1600); };
      try {
        navigator.clipboard.writeText('npm i ttyhawk').then(done, done);
      } catch {
        done();
      }
    },
  },
});

V.component('theme-toggle', {
  state: () => {
    const set = document.documentElement.getAttribute('data-theme');
    return { dark: set ? set === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches };
  },
  methods: {
    flip() {
      this.dark = !this.dark;
      const theme = this.dark ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', theme);
      try { localStorage.setItem('ttyhawk-theme', theme); } catch {}
    },
  },
});

V.component('lang-menu', {
  // idx tracks the item that should hold focus, so a second ArrowDown on the
  // button (pressed before focus has moved into the menu) steps to the next
  // item instead of landing on the first one again.
  state: () => ({ open: false, idx: -1 }),
  methods: {
    items() { return [...document.querySelectorAll('#lang-list [role=menuitem]')]; },
    focusAt(i) {
      const list = this.items();
      this.idx = (i + list.length) % list.length;
      after(() => this.items()[this.idx].focus());
    },
    toggle() {
      this.open = !this.open;
      if (this.open) {
        const list = this.items();
        const cur = list.findIndex((el) => el.getAttribute('aria-current') === 'page');
        this.focusAt(cur < 0 ? 0 : cur);
      } else this.idx = -1;
    },
    btnKey(e) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const down = e.key === 'ArrowDown';
      if (!this.open || this.idx < 0) {
        this.open = true;
        this.focusAt(down ? 0 : -1);
      } else this.focusAt(this.idx + (down ? 1 : -1));
    },
    menuKey(e) {
      const list = this.items();
      const found = list.indexOf(document.activeElement);
      const i = found < 0 ? this.idx : found;
      let next = -1;
      if (e.key === 'ArrowDown') next = (i + 1) % list.length;
      else if (e.key === 'ArrowUp') next = (i - 1 + list.length) % list.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = list.length - 1;
      else if (e.key === 'Escape' || e.key === 'Tab') {
        this.open = false;
        this.idx = -1;
        if (e.key === 'Escape') document.getElementById('lang-btn').focus();
        return;
      } else return;
      e.preventDefault();
      this.idx = next;
      list[next].focus();
    },
    remember(code) {
      try { localStorage.setItem('ttyhawk-lang', code); } catch {}
    },
  },
});

V.component('code-tabs', {
  state: () => ({
    current: 0,
    copied: false,
    tabs: [
      { id: 'quick', label: T.tabQuick, file: 'app.js' },
      { id: 'test', label: T.tabTest, file: 'cli.test.js' },
      { id: 'cli', label: T.tabCli, file: 'bin/cli.js' },
      { id: 'node', label: T.tabNode, file: 'depth.js' },
    ],
  }),
  methods: {
    key(e) {
      const n = this.tabs.length;
      let i = this.current;
      if (e.key === 'ArrowRight') i = (i + 1) % n;
      else if (e.key === 'ArrowLeft') i = (i - 1 + n) % n;
      else if (e.key === 'Home') i = 0;
      else if (e.key === 'End') i = n - 1;
      else return;
      e.preventDefault();
      this.current = i;
      after(() => document.getElementById('tab-' + this.tabs[i].id).focus());
    },
    copy() {
      const pre = document.querySelector('#panel-' + this.tabs[this.current].id + ' pre');
      const text = [...pre.querySelectorAll('.ln')].map((l) => l.textContent).join('\n');
      const done = () => { this.copied = true; setTimeout(() => { this.copied = false; }, 1600); };
      try {
        navigator.clipboard.writeText(text).then(done, done);
      } catch {
        done();
      }
    },
  },
});

V.component('faq-list', {
  state: () => ({ open: 0 }),
  methods: {
    flip(i) { this.open = this.open === i ? -1 : i; },
  },
});

/* phosphor: amber or green tube, only shown in dark mode */
V.component('phosphor-toggle', {
  state: () => ({ green: document.documentElement.getAttribute('data-phosphor') === 'green' }),
  computed: {
    label() { return T.phosphorLabel + ': ' + (this.green ? 'green' : 'amber'); },
  },
  methods: {
    flip() {
      this.green = !this.green;
      const v = this.green ? 'green' : 'amber';
      document.documentElement.setAttribute('data-phosphor', v);
      try { localStorage.setItem('ttyhawk-phosphor', v); } catch {}
    },
  },
});

/* hotkeys can be turned off (WCAG 2.1.4) */
V.component('hotkeys-toggle', {
  state: () => ({ on: document.documentElement.getAttribute('data-hotkeys') !== 'off' }),
  methods: {
    flip() {
      this.on = !this.on;
      if (this.on) document.documentElement.removeAttribute('data-hotkeys');
      else document.documentElement.setAttribute('data-hotkeys', 'off');
      try { localStorage.setItem('ttyhawk-hotkeys', this.on ? 'on' : 'off'); } catch {}
    },
  },
});

/* the command line in the status line */
const SECTIONS = ['playground', 'why', 'features', 'rules', 'api', 'compare', 'bench', 'size', 'compat', 'faq'];
const ALIASES = { play: 'playground', pg: 'playground', feat: 'features', bench: 'bench', man: 'api', docs: 'api', vs: 'compare' };
const COMMANDS = ['help', 'top', 'theme', 'phosphor', 'keys', 'lang', ...SECTIONS, ...Object.keys(ALIASES)];
const click = (sel) => { const el = document.querySelector(sel); if (el) el.click(); return !!el; };

V.component('cmd-line', {
  state: () => ({ text: '', msg: '' }),
  methods: {
    run() {
      const [cmd = '', arg = ''] = this.text.trim().toLowerCase().split(/\s+/);
      this.text = '';
      if (!cmd) return;
      const id = ALIASES[cmd] || (SECTIONS.includes(cmd) ? cmd : null);
      if (cmd === 'help' || cmd === '?') this.msg = T.cmdHelp;
      else if (id || cmd === 'top') {
        const el = cmd === 'top' ? document.getElementById('top') : document.getElementById(id);
        el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        this.msg = T.cmdDone;
      } else if (cmd === 'theme') this.msg = click('.menubar [role=switch]') ? T.cmdDone : T.cmdUnknown;
      else if (cmd === 'phosphor') this.msg = click('.phos button') ? T.cmdDone : T.cmdUnknown;
      else if (cmd === 'keys') this.msg = click('.statusline .sw') ? T.cmdDone : T.cmdUnknown;
      else if (cmd === 'lang' && arg) this.msg = click(`#lang-list a[hreflang="${arg.replace(/[^a-z]/g, '')}"]`) ? T.cmdDone : T.cmdUnknown;
      else this.msg = T.cmdUnknown;
    },
    key(e) {
      if (e.key === 'Enter') { e.preventDefault(); this.run(); }
      else if (e.key === 'Escape') { this.text = ''; e.target.blur(); }
      else if (e.key === 'Tab' && this.text.trim()) {
        const hit = COMMANDS.find((c) => c.startsWith(this.text.trim().toLowerCase()));
        if (hit) { e.preventDefault(); this.text = hit; }
      }
    },
  },
});

/* features: a two pane browser driven by the arrow keys */
V.component('feature-browser', {
  state: () => ({ sel: 0 }),
  methods: {
    pick(i) { this.sel = i; },
    key(e) {
      const n = document.querySelectorAll('.fm-list [role=tab]').length;
      let i = this.sel;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') i = (i + 1) % n;
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') i = (i - 1 + n) % n;
      else if (e.key === 'Home') i = 0;
      else if (e.key === 'End') i = n - 1;
      else return;
      e.preventDefault();
      this.sel = i;
      after(() => document.getElementById('ft-' + i).focus());
    },
  },
});
