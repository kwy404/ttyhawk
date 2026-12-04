// Property style checks over randomly generated environments, with a fixed
// seed so failures reproduce. Each property states a rule from the README.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import * as esm from '../src/index.js';

const cjs = createRequire(import.meta.url)('../dist/index.cjs');

function mulberry32(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pools = {
  TERM: ['xterm', 'xterm-256color', 'dumb', 'linux', 'screen', 'xterm-kitty', 'wezterm', 'unknown', ''],
  COLORTERM: ['truecolor', '24bit', 'yes', ''],
  TERM_PROGRAM: ['iTerm.app', 'Apple_Terminal', 'vscode', 'WezTerm', 'ghostty', 'Hyper'],
  TERM_PROGRAM_VERSION: ['3.5.0', '2.9', '1.95.0', '20240203-110809-5046fc22'],
  NO_COLOR: ['1', '', '0'],
  FORCE_COLOR: ['0', '1', '2', '3', '4', 'true', 'false', '', 'yes'],
  CLICOLOR: ['0', '1', ''],
  CLICOLOR_FORCE: ['0', '1', ''],
  CI: ['true', 'false', '0', ''],
  GITHUB_ACTIONS: ['true'],
  GITLAB_CI: ['true'],
  WT_SESSION: ['abc'],
  VTE_VERSION: ['7600', '4803'],
  LANG: ['en_US.UTF-8', 'C', 'en_US.ISO-8859-1'],
  COLUMNS: ['100', 'x'],
  LINES: ['40', '-1'],
};

function randomCase(rand) {
  const env = {};
  for (const [key, values] of Object.entries(pools)) {
    if (rand() < 0.35) env[key] = values[Math.floor(rand() * values.length)];
  }
  const argvPool = [[], ['--no-color'], ['--color'], ['--color=256'], ['--color=16m'], ['--hyperlink'], ['--', '--no-color']];
  return {
    env,
    platform: ['linux', 'darwin', 'win32'][Math.floor(rand() * 3)],
    osRelease: ['10.0.22631', '10.0.10586', '6.1.7601'][Math.floor(rand() * 3)],
    isTTY: rand() < 0.6,
    argv: rand() < 0.3 ? argvPool[Math.floor(rand() * argvPool.length)] : undefined,
  };
}

const RUNS = 3000;

test('properties hold for random environments (seed 404)', () => {
  const rand = mulberry32(404);
  for (let i = 0; i < RUNS; i++) {
    const options = randomCase(rand);
    const { env, argv } = options;
    const label = JSON.stringify(options);
    const r = esm.detect(null, options);

    // Shape and ranges.
    assert.ok([0, 1, 2, 3].includes(r.colorLevel), label);
    assert.equal(typeof r.unicode, 'boolean');
    assert.equal(typeof r.hyperlinks, 'boolean');
    assert.ok(Number.isInteger(r.columns) && r.columns > 0);
    assert.ok(Number.isInteger(r.rows) && r.rows > 0);
    assert.equal(r.isTTY, options.isTTY);

    // detect() equals the individual functions.
    assert.equal(r.colorLevel, esm.colorLevel(null, options), label);
    assert.equal(r.unicode, esm.supportsUnicode(options), label);
    assert.equal(r.hyperlinks, esm.supportsHyperlinks(null, options), label);
    assert.equal(r.isCI, esm.isCI(options), label);
    assert.equal(r.ciName, esm.ciName(options), label);
    assert.deepEqual({ columns: r.columns, rows: r.rows }, esm.terminalSize(null, options));

    // The CommonJS build gives the same answer.
    assert.deepEqual(cjs.detect(null, options), r, label);

    // Round trip through Node's bit depth.
    assert.equal(esm.fromColorDepth(esm.toColorDepth(r.colorLevel)), r.colorLevel);

    const flagsOn = Array.isArray(argv) && argv.some((a) => a === '--no-color' || a.startsWith('--color'))
      && argv.indexOf('--') !== 0;
    if (!flagsOn) {
      const force = env.FORCE_COLOR;
      // A numeric FORCE_COLOR fixes the level.
      if (force !== undefined && /^\d+$/.test(force)) assert.equal(r.colorLevel, Math.min(Number(force), 3), label);
      // NO_COLOR wins unless FORCE_COLOR is set.
      if (env.NO_COLOR && !force) assert.equal(r.colorLevel, 0, label);
      // FORCE_COLOR=false always wins.
      if (force === 'false') assert.equal(r.colorLevel, 0, label);
      // Without a TTY, only forcing gives color.
      const forced = (force && force !== '0' && force !== 'false') || (env.CLICOLOR_FORCE === '1');
      if (!options.isTTY && !forced) assert.equal(r.colorLevel, 0, label);
    }
    // Without a TTY, hyperlinks need forcing.
    if (!options.isTTY && !(argv && argv[0] === '--hyperlink')) assert.equal(r.hyperlinks, false, label);
    // CI=false or CI=0 always opts out.
    if (env.CI === 'false' || env.CI === '0') assert.equal(r.isCI, false, label);
    if (r.ciName !== null) assert.equal(r.isCI, true);
  }
});

test('results never depend on the order of env keys', () => {
  const rand = mulberry32(7);
  for (let i = 0; i < 500; i++) {
    const options = randomCase(rand);
    const reversed = Object.fromEntries(Object.entries(options.env).reverse());
    assert.deepEqual(esm.detect(null, { ...options, env: reversed }), esm.detect(null, options));
  }
});
