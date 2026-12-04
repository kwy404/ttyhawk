// Benchmarks ttyhawk against Node's getColorDepth and popular packages.
// The packages are not dependencies: install them in a scratch directory and
// point BENCH_DEPS at its node_modules, for example
//   npm i --prefix ../scratch supports-color is-unicode-supported supports-hyperlinks
//   BENCH_DEPS=../scratch/node_modules node bench/run.mjs
// Every library reads the same values from process.env.
import tty from 'node:tty';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { resolve, join, dirname } from 'node:path';
import { readFileSync } from 'node:fs';
import { colorLevel, supportsUnicode, supportsHyperlinks, detect } from '../src/index.js';

const ENV = { TERM: 'xterm-256color', COLORTERM: 'truecolor', TERM_PROGRAM: 'vscode', TERM_PROGRAM_VERSION: '1.95.0', LANG: 'en_US.UTF-8' };
for (const key of ['NO_COLOR', 'FORCE_COLOR', 'CI', 'GITHUB_ACTIONS', 'WT_SESSION', 'TF_BUILD']) delete process.env[key];
Object.assign(process.env, ENV);
const stream = { isTTY: true, columns: 120, rows: 40 };

async function optional(name) {
  const base = process.env.BENCH_DEPS;
  if (!base) return null;
  try {
    const require = createRequire(join(resolve(base), 'noop.js'));
    const entry = require.resolve(name);
    const { version } = JSON.parse(readFileSync(join(dirname(entry), 'package.json'), 'utf8'));
    return { mod: await import(pathToFileURL(entry).href), version };
  } catch (error) {
    console.error(`skip ${name}: ${error.message}`);
    return null;
  }
}

function bench(label, fn) {
  let sink = 0;
  const run = (iterations) => {
    const start = process.hrtime.bigint();
    for (let i = 0; i < iterations; i++) sink ^= fn() ? 1 : 0;
    return Number(process.hrtime.bigint() - start) / 1e9;
  };
  run(20000); // warmup
  let iterations = 20000;
  while (run(iterations) < 0.1) iterations *= 2;
  const rates = [];
  for (let i = 0; i < 5; i++) rates.push(iterations / run(iterations));
  rates.sort((a, b) => a - b);
  const median = rates[2];
  if (sink === 2) console.log('');
  return { label, opsPerSec: median };
}

const supportsColor = await optional('supports-color');
const unicodeLib = await optional('is-unicode-supported');
const hyperlinkLib = await optional('supports-hyperlinks');

const groups = [];
const getColorDepth = tty.WriteStream.prototype.getColorDepth;

groups.push(['Color level', [
  bench('ttyhawk colorLevel (env object)', () => colorLevel(stream, { env: ENV })),
  bench('ttyhawk colorLevel (process.env)', () => colorLevel(stream)),
  bench('node getColorDepth (process.env)', () => getColorDepth.call(stream)),
  supportsColor && bench(`supports-color ${supportsColor.version}`, () => supportsColor.mod.createSupportsColor(stream)),
]]);

groups.push(['Unicode', [
  bench('ttyhawk supportsUnicode (process.env)', () => supportsUnicode()),
  unicodeLib && bench(`is-unicode-supported ${unicodeLib.version}`, () => unicodeLib.mod.default()),
]]);

groups.push(['Hyperlinks', [
  bench('ttyhawk supportsHyperlinks (process.env)', () => supportsHyperlinks(stream)),
  hyperlinkLib && bench(`supports-hyperlinks ${hyperlinkLib.version}`, () => hyperlinkLib.mod.createSupportsHyperlinks(stream)),
]]);

groups.push(['Everything', [bench('ttyhawk detect (process.env)', () => detect(stream))]]);

const fmt = (n) => Math.round(n).toLocaleString('en-US');
console.log(`Node ${process.version}, ${os.cpus()[0].model.trim()}, ${os.platform()} ${os.release()}\n`);
const json = [];
for (const [title, rows] of groups) {
  console.log(`| ${title} | ops/s |\n| --- | ---: |`);
  for (const row of rows.filter(Boolean)) {
    console.log(`| ${row.label} | ${fmt(row.opsPerSec)} |`);
    json.push({ group: title, ...row });
  }
  console.log('');
}
if (process.argv.includes('--json')) console.log(JSON.stringify(json));
