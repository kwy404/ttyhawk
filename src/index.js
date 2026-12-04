/**
 * ttyhawk: terminal capability detection for Node, Bun, Deno and browsers.
 *
 * Every function is pure with respect to its inputs: pass `env`, `argv`,
 * `platform`, `osRelease` and `isTTY` to get a deterministic answer, or leave
 * them out to read the current runtime. Nothing is computed at import time.
 *
 * @module ttyhawk
 */

const G = globalThis;

/**
 * @typedef {0 | 1 | 2 | 3} ColorLevel
 * 0 no color, 1 basic 16 colors, 2 256 colors, 3 truecolor (16 million).
 */

/**
 * @typedef {object} DetectOptions
 * @property {Record<string, string | undefined>} [env] Environment to read. Defaults to `process.env` (or `Deno.env`), or `{}` in a browser.
 * @property {boolean | readonly string[]} [argv] `true` reads `--color` style flags from the real command line, an array is used as the argument list. Off by default.
 * @property {string} [platform] Platform name as in `process.platform`. Defaults to the current one.
 * @property {string} [osRelease] OS release as in `os.release()`, used for the Windows build number. Defaults to the current one when it can be read.
 * @property {boolean} [isTTY] Overrides `stream.isTTY`.
 */

/**
 * @typedef {object} Capabilities
 * @property {boolean} isTTY Whether the stream is an interactive terminal.
 * @property {ColorLevel} colorLevel Color support level.
 * @property {boolean} unicode Whether unicode symbols render.
 * @property {boolean} hyperlinks Whether OSC 8 hyperlinks render.
 * @property {number} columns Terminal width in cells.
 * @property {number} rows Terminal height in cells.
 * @property {boolean} isCI Whether the process runs in continuous integration.
 * @property {string | null} ciName Name of the CI provider, or null.
 */

/* ------------------------------------------------------------------ */
/* Runtime defaults                                                    */
/* ------------------------------------------------------------------ */

function defaultStream() {
  const p = G.process;
  return p ? p.stdout : undefined;
}

function defaultEnv() {
  try {
    const p = G.process;
    if (p && p.env) return p.env;
  } catch {
    /* Deno without --allow-env */
  }
  try {
    return G.Deno.env.toObject();
  } catch {
    return {};
  }
}

function defaultPlatform() {
  const p = G.process;
  if (p && typeof p.platform === 'string') return p.platform;
  const d = G.Deno;
  if (d && d.build) return d.build.os === 'windows' ? 'win32' : d.build.os;
  return '';
}

/** @type {unknown} */
let cachedOs;
let cachedRelease = '';

function defaultOsRelease() {
  try {
    const p = G.process;
    const os = p && typeof p.getBuiltinModule === 'function' ? p.getBuiltinModule('os') : undefined;
    if (os) {
      if (os !== cachedOs) {
        cachedRelease = String(os.release());
        cachedOs = os;
      }
      return cachedRelease;
    }
    if (G.Deno && typeof G.Deno.osRelease === 'function') return String(G.Deno.osRelease());
  } catch {
    /* permission denied or not available */
  }
  return '';
}

function defaultArgs() {
  const d = G.Deno;
  if (d && Array.isArray(d.args)) return d.args;
  const p = G.process;
  return p && Array.isArray(p.argv) ? p.argv.slice(2) : [];
}

/**
 * Builds a safe, memoized reader over an env object. Values are strings or
 * undefined; a getter that throws (Deno permission proxy) reads as undefined.
 * Memoizing matters for `process.env`, where every read crosses into C++.
 * @param {Record<string, unknown>} env
 * @returns {(key: string) => string | undefined}
 */
function reader(env) {
  /** @type {Map<string, string | undefined>} */
  const seen = new Map();
  return (key) => {
    if (seen.has(key)) return seen.get(key);
    let value;
    try {
      const raw = env[key];
      value = raw == null ? undefined : String(raw);
    } catch {
      value = undefined;
    }
    seen.set(key, value);
    return value;
  };
}

/* ------------------------------------------------------------------ */
/* Small parsers                                                       */
/* ------------------------------------------------------------------ */

/** @param {string | undefined} v */
const filled = (v) => v !== undefined && v !== '';

/**
 * Splits a version such as `3.4.19` or `20240203-110809-5046fc22` into numbers.
 * @param {string | undefined} v
 * @returns {number[]}
 */
function version(v) {
  return String(v || '')
    .split(/[.-]/)
    .map((n) => parseInt(n, 10) || 0);
}

/**
 * Returns the value of the last `--name`, `--name=value`, `--no-name` flag
 * (plural `--names` accepted) before a `--` terminator. `--no-name` maps to
 * `'false'` and a bare `--name` to `'true'`.
 * @param {readonly string[]} args
 * @param {string} name
 * @returns {string | undefined}
 */
function flag(args, name) {
  let found;
  for (const arg of args) {
    if (arg === '--') break;
    if (arg === '--' + name || arg === '--' + name + 's') found = 'true';
    else if (arg === '--no-' + name || arg === '--no-' + name + 's') found = 'false';
    else if (arg.startsWith('--' + name + '=')) found = arg.slice(name.length + 3).toLowerCase();
  }
  return found;
}

/**
 * Parses a forcing value. Returns a level, `true` (force on, keep the
 * detected depth) or undefined (no opinion).
 * @param {string | undefined} v
 * @param {boolean} fromFlag
 * @returns {ColorLevel | true | undefined}
 */
function forcing(v, fromFlag) {
  if (!filled(v)) return undefined;
  const s = /** @type {string} */ (v).trim().toLowerCase();
  if (s === '0' || s === 'false' || s === 'never') return 0;
  if (s === 'true' || s === 'always') return true;
  if (fromFlag) {
    if (s === '16') return 1;
    if (s === '256') return 2;
    if (s === '16m' || s === 'full' || s === 'truecolor' || s === '24bit') return 3;
    return /^[123]$/.test(s) ? /** @type {ColorLevel} */ (Number(s)) : undefined;
  }
  if (/^\d+$/.test(s)) return /** @type {ColorLevel} */ (Math.min(Number(s), 3));
  return true;
}

/**
 * @param {DetectOptions} options
 */
function context(options) {
  const get = reader(options.env || defaultEnv());
  /** @type {{ isCI: boolean, name: string | null } | undefined} */
  let info;
  const platform = options.platform !== undefined ? options.platform : defaultPlatform();
  const args = Array.isArray(options.argv) ? options.argv : options.argv === true ? defaultArgs() : null;
  return { get, platform, args, options, ci: () => info || (info = ci(get)) };
}

/* ------------------------------------------------------------------ */
/* CI                                                                  */
/* ------------------------------------------------------------------ */

/**
 * Providers in lookup order: name, then the variables that must all be set.
 * @type {ReadonlyArray<readonly [string, string]>}
 */
const PROVIDERS = [
  ['GitHub Actions', 'GITHUB_ACTIONS'],
  ['GitLab CI', 'GITLAB_CI'],
  ['CircleCI', 'CIRCLECI'],
  ['Travis CI', 'TRAVIS'],
  ['Buildkite', 'BUILDKITE'],
  ['Azure Pipelines', 'TF_BUILD'],
  ['Jenkins', 'JENKINS_URL BUILD_ID'],
  ['TeamCity', 'TEAMCITY_VERSION'],
  ['Bitbucket Pipelines', 'BITBUCKET_COMMIT'],
  ['Vercel', 'VERCEL'],
  ['Vercel', 'NOW_BUILDER'],
  ['Netlify', 'NETLIFY'],
];

/**
 * @param {(key: string) => string | undefined} get
 * @returns {{ isCI: boolean, name: string | null }}
 */
function ci(get) {
  const flagValue = get('CI');
  if (flagValue === 'false' || flagValue === '0') return { isCI: false, name: null };
  for (const [name, keys] of PROVIDERS) {
    if (keys.split(' ').every((k) => filled(get(k)))) return { isCI: true, name };
  }
  return { isCI: filled(flagValue) || filled(get('CONTINUOUS_INTEGRATION')), name: null };
}

/** Color level of CI log viewers known to render ANSI (same table as Node). */
const CI_COLOR = {
  'GitHub Actions': 3,
  CircleCI: 3,
  'GitLab CI': 2,
  'Travis CI': 2,
  Buildkite: 2,
  'Azure Pipelines': 1,
};

/* ------------------------------------------------------------------ */
/* Color                                                               */
/* ------------------------------------------------------------------ */

/**
 * Windows console color depth from the OS build number.
 * @param {string} release
 * @returns {ColorLevel}
 */
function windowsLevel(release) {
  if (!release) return 3;
  const [major, , build = 0] = version(release);
  if (major < 10) return 1;
  if (build >= 14931) return 3;
  if (build >= 10586) return 2;
  return 1;
}

/**
 * Level reported by the terminal itself, with a TTY assumed.
 * @param {ReturnType<typeof context>} c
 * @param {boolean} cliColor
 * @returns {ColorLevel}
 */
function sniff(c, cliColor) {
  const { get } = c;
  const term = (get('TERM') || '').toLowerCase();
  if (term === 'dumb') return 0;

  if (c.platform === 'win32') {
    if (filled(get('WT_SESSION'))) return 3;
    return windowsLevel(c.options.osRelease !== undefined ? c.options.osRelease : defaultOsRelease());
  }

  const info = c.ci();
  if (info.isCI) {
    if (info.name === 'TeamCity') {
      const [major, minor] = version(get('TEAMCITY_VERSION'));
      return major > 9 || (major === 9 && minor >= 1) ? 1 : 0;
    }
    const level = info.name && CI_COLOR[/** @type {keyof typeof CI_COLOR} */ (info.name)];
    if (level) return /** @type {ColorLevel} */ (level);
  }

  const colorterm = (get('COLORTERM') || '').toLowerCase();
  if (colorterm === 'truecolor' || colorterm === '24bit') return 3;

  switch (get('TERM_PROGRAM')) {
    case 'iTerm.app':
      return version(get('TERM_PROGRAM_VERSION'))[0] >= 3 ? 3 : 2;
    case 'Apple_Terminal':
      return 2;
    case 'vscode':
    case 'WezTerm':
    case 'ghostty':
      return 3;
  }

  if (/^(?:xterm-kitty|xterm-ghostty|wezterm|alacritty|foot)$|-(?:truecolor|24bit|direct)$/.test(term)) return 3;
  if (/-256(?:color)?$/.test(term)) return 2;
  if (/^(?:xterm|screen|tmux|vt[12]\d\d|rxvt|ansi|cygwin|linux|konsole|putty|eterm)|color/.test(term)) return 1;
  if (colorterm || cliColor) return 1;
  return 0;
}

/**
 * @param {ReturnType<typeof context>} c
 * @param {boolean} tty
 * @returns {ColorLevel}
 */
function color(c, tty) {
  const { get } = c;
  let force = c.args ? forcing(flag(c.args, 'color'), true) : undefined;
  if (force === undefined) force = forcing(get('FORCE_COLOR'), false);
  if (force === 0) return 0;
  if (typeof force === 'number') return force;

  const cli = get('CLICOLOR');
  if (force === undefined) {
    if (filled(get('NO_COLOR')) || filled(get('NODE_DISABLE_COLORS'))) return 0;
    const cliForce = get('CLICOLOR_FORCE');
    if (filled(cliForce) && cliForce !== '0') force = true;
    else if (cli === '0') return 0;
  }

  if (!force && !tty) return 0;
  const level = sniff(c, filled(cli) && cli !== '0');
  return force && level === 0 ? 1 : level;
}

/* ------------------------------------------------------------------ */
/* Unicode and hyperlinks                                              */
/* ------------------------------------------------------------------ */

/**
 * @param {ReturnType<typeof context>} c
 * @returns {boolean}
 */
function unicode(c) {
  const { get } = c;
  const term = get('TERM');
  if (c.platform !== 'win32') {
    if (term === 'linux') return false;
    const locale = get('LC_ALL') || get('LC_CTYPE') || get('LANG') || '';
    const dot = locale.indexOf('.');
    if (dot === -1) return true;
    return /^utf-?8$/i.test(locale.slice(dot + 1).split('@')[0]);
  }
  const program = get('TERM_PROGRAM');
  return (
    filled(get('WT_SESSION')) ||
    filled(get('TERMINUS_SUBLIME')) ||
    get('ConEmuTask') === '{cmd::Cmder}' ||
    program === 'vscode' ||
    program === 'Terminus-Sublime' ||
    program === 'WezTerm' ||
    term === 'xterm-256color' ||
    term === 'alacritty' ||
    term === 'rxvt-unicode' ||
    term === 'rxvt-unicode-256color' ||
    get('TERMINAL_EMULATOR') === 'JetBrains-JediTerm' ||
    c.ci().isCI
  );
}

/**
 * @param {ReturnType<typeof context>} c
 * @param {boolean} tty
 * @returns {boolean}
 */
function hyperlinks(c, tty) {
  const { get } = c;
  const forced = get('FORCE_HYPERLINK');
  if (filled(forced)) return !/^(?:0|false)$/i.test(/** @type {string} */ (forced).trim());
  if (c.args) {
    const f = flag(c.args, 'hyperlink');
    if (f === 'false' || f === 'never' || f === '0') return false;
    if (f === 'true' || f === 'always' || f === '1') return true;
  }
  if (!tty || get('TERM') === 'dumb') return false;
  if (filled(get('WT_SESSION'))) return true;
  if (c.ci().isCI) return false;

  const v = version(get('TERM_PROGRAM_VERSION'));
  switch (get('TERM_PROGRAM')) {
    case 'iTerm.app':
      return v[0] > 3 || (v[0] === 3 && v[1] >= 1);
    case 'WezTerm':
      return v[0] >= 20200620;
    case 'vscode':
      return v[0] > 1 || (v[0] === 1 && v[1] >= 72);
    case 'ghostty':
      return true;
  }
  if (c.platform === 'win32') return false;

  const vte = get('VTE_VERSION');
  if (filled(vte)) {
    // VTE_VERSION is 5402 for 0.54.2. Support landed in 0.50; 0.50.0 is reported to crash.
    const [a, b = 0, d = 0] = version(vte);
    return (/^\d+$/.test(/** @type {string} */ (vte)) ? a : a * 10000 + b * 100 + d) > 5000;
  }
  return /^(?:xterm-kitty|xterm-ghostty|wezterm|alacritty|foot)$/.test(get('TERM') || '');
}

/* ------------------------------------------------------------------ */
/* Size                                                                */
/* ------------------------------------------------------------------ */

/** @param {string | undefined} v */
function positive(v) {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : 0;
}

/**
 * @param {any} stream
 * @param {(key: string) => string | undefined} get
 * @returns {{ columns: number, rows: number }}
 */
function size(stream, get) {
  let columns = 0;
  let rows = 0;
  if (stream) {
    columns = positive(stream.columns);
    rows = positive(stream.rows);
    if ((!columns || !rows) && typeof stream.getWindowSize === 'function') {
      try {
        const [c, r] = stream.getWindowSize();
        columns = columns || positive(c);
        rows = rows || positive(r);
      } catch {
        /* not a terminal */
      }
    }
  }
  return {
    columns: columns || positive(get('COLUMNS')) || 80,
    rows: rows || positive(get('LINES')) || 24,
  };
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

/**
 * @param {any} stream
 * @param {DetectOptions} options
 */
function isTTYOf(stream, options) {
  return options.isTTY !== undefined ? Boolean(options.isTTY) : Boolean(stream && stream.isTTY);
}

/**
 * Detects everything at once.
 * @param {any} [stream] Output stream, defaults to `process.stdout`.
 * @param {DetectOptions} [options]
 * @returns {Capabilities}
 */
export function detect(stream = defaultStream(), options = {}) {
  const c = context(options);
  const tty = isTTYOf(stream, options);
  const info = c.ci();
  const { columns, rows } = size(stream, c.get);
  return {
    isTTY: tty,
    colorLevel: color(c, tty),
    unicode: unicode(c),
    hyperlinks: hyperlinks(c, tty),
    columns,
    rows,
    isCI: info.isCI,
    ciName: info.name,
  };
}

/**
 * Color support level of a stream: 0 none, 1 basic, 2 256 colors, 3 truecolor.
 * @param {any} [stream] Output stream, defaults to `process.stdout`.
 * @param {DetectOptions} [options]
 * @returns {ColorLevel}
 */
export function colorLevel(stream = defaultStream(), options = {}) {
  return color(context(options), isTTYOf(stream, options));
}

/**
 * Whether unicode symbols such as box drawing and check marks render.
 * Independent of the stream: piping to a file keeps UTF-8 intact.
 * @param {Pick<DetectOptions, 'env' | 'platform'>} [options]
 * @returns {boolean}
 */
export function supportsUnicode(options = {}) {
  return unicode(context(options));
}

/**
 * Whether the terminal renders OSC 8 hyperlinks.
 * @param {any} [stream] Output stream, defaults to `process.stdout`.
 * @param {DetectOptions} [options]
 * @returns {boolean}
 */
export function supportsHyperlinks(stream = defaultStream(), options = {}) {
  return hyperlinks(context(options), isTTYOf(stream, options));
}

/**
 * Whether the process runs in continuous integration. `CI=false` or `CI=0`
 * opts out even when a provider variable is set.
 * @param {Pick<DetectOptions, 'env'>} [options]
 * @returns {boolean}
 */
export function isCI(options = {}) {
  return context(options).ci().isCI;
}

/**
 * Name of the detected CI provider, such as `GitHub Actions`, or null.
 * @param {Pick<DetectOptions, 'env'>} [options]
 * @returns {string | null}
 */
export function ciName(options = {}) {
  return context(options).ci().name;
}

/**
 * Terminal size in cells. Reads the stream, then `COLUMNS` and `LINES`,
 * then falls back to 80 by 24.
 * @param {any} [stream] Output stream, defaults to `process.stdout`.
 * @param {Pick<DetectOptions, 'env'>} [options]
 * @returns {{ columns: number, rows: number }}
 */
export function terminalSize(stream = defaultStream(), options = {}) {
  return size(stream, context(options).get);
}

const DEPTHS = [1, 4, 8, 24];

/**
 * Converts a color level to the bit depth used by Node's
 * `tty.WriteStream#getColorDepth()`: 0 to 1, 1 to 4, 2 to 8, 3 to 24.
 * @param {number} level
 * @returns {1 | 4 | 8 | 24}
 */
export function toColorDepth(level) {
  const depth = DEPTHS[level];
  if (depth === undefined) throw new RangeError('ttyhawk: color level must be 0, 1, 2 or 3, got ' + String(level));
  return /** @type {1 | 4 | 8 | 24} */ (depth);
}

/**
 * Converts a bit depth from `getColorDepth()` back to a color level.
 * @param {number} depth
 * @returns {ColorLevel}
 */
export function fromColorDepth(depth) {
  const level = DEPTHS.indexOf(depth);
  if (level === -1) throw new RangeError('ttyhawk: color depth must be 1, 4, 8 or 24, got ' + String(depth));
  return /** @type {ColorLevel} */ (level);
}
