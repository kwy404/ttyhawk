// Runtime smoke test for Bun and Deno (and Node): no test runner needed.
//   bun scripts/smoke.mjs
//   deno run --allow-env --allow-sys scripts/smoke.mjs
import * as t from '../src/index.js';

const check = (ok, label) => {
  if (!ok) throw new Error('smoke: ' + label);
};
const env = { TERM: 'xterm-256color', GITHUB_ACTIONS: 'true' };
check(t.colorLevel(null, { env, platform: 'linux', isTTY: true }) === 3, 'colorLevel');
check(t.colorLevel(null, { env: { NO_COLOR: '1' }, isTTY: true }) === 0, 'NO_COLOR');
check(t.ciName({ env }) === 'GitHub Actions', 'ciName');
check(t.supportsHyperlinks(null, { env: { TERM_PROGRAM: 'ghostty' }, platform: 'linux', isTTY: true }), 'hyperlinks');
check(t.supportsUnicode({ env: { TERM: 'linux' }, platform: 'linux' }) === false, 'unicode');
check(t.toColorDepth(2) === 8, 'depth');
const live = t.detect();
check(typeof live.isTTY === 'boolean' && live.columns > 0, 'detect');
console.log('smoke ok', JSON.stringify(live));
