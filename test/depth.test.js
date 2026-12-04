// Parity with Node's tty.WriteStream#getColorDepth(env), which returns a bit
// depth (1, 4, 8 or 24) for a stream already known to be a TTY.
// https://nodejs.org/api/tty.html#writestreamgetcolordepthenv
// getColorDepth reads process.platform at call time, so the platform is
// swapped for the duration of each call to compare like with like.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import tty from 'node:tty';
import { colorLevel, toColorDepth, fromColorDepth } from '../src/index.js';

const getColorDepth = tty.WriteStream.prototype.getColorDepth;
const descriptor = Object.getOwnPropertyDescriptor(process, 'platform');

function nodeDepth(env, platform) {
  Object.defineProperty(process, 'platform', { ...descriptor, value: platform });
  try {
    return getColorDepth.call({}, env);
  } finally {
    Object.defineProperty(process, 'platform', descriptor);
  }
}

// The tables were checked against Node 24. Older lines changed getColorDepth
// over time (empty NO_COLOR, CI table), so parity runs on 24 and later only.
const parity = { skip: Number(process.versions.node.split('.')[0]) < 24 && 'needs Node 24 or later' };

const ours = (env, platform) => toColorDepth(colorLevel(null, { env, platform, isTTY: true }));

test('toColorDepth and fromColorDepth round trip', () => {
  assert.deepEqual([0, 1, 2, 3].map(toColorDepth), [1, 4, 8, 24]);
  assert.deepEqual([1, 4, 8, 24].map(fromColorDepth), [0, 1, 2, 3]);
});

test('out of range values throw RangeError with a clear message', () => {
  assert.throws(() => toColorDepth(4), { name: 'RangeError', message: 'ttyhawk: color level must be 0, 1, 2 or 3, got 4' });
  assert.throws(() => toColorDepth(-1), RangeError);
  assert.throws(() => toColorDepth(1.5), RangeError);
  assert.throws(() => fromColorDepth(16), { name: 'RangeError', message: 'ttyhawk: color depth must be 1, 4, 8 or 24, got 16' });
  assert.throws(() => fromColorDepth('24'), RangeError);
});

/** Environments where ttyhawk and Node agree (on Linux). */
const agree = [
  {},
  { TERM: 'dumb' },
  { NO_COLOR: '1', TERM: 'xterm-256color' },
  { NO_COLOR: '', TERM: 'xterm-256color' },
  { NODE_DISABLE_COLORS: '1', TERM: 'xterm' },
  { FORCE_COLOR: '0' },
  { FORCE_COLOR: 'false' },
  { FORCE_COLOR: '1' },
  { FORCE_COLOR: '2' },
  { FORCE_COLOR: '3' },
  { FORCE_COLOR: '2', NO_COLOR: '1' },
  { TERM: 'xterm' },
  { TERM: 'xterm-256color' },
  { TERM: 'xterm-truecolor' },
  { TERM: 'xterm-kitty' },
  { TERM: 'linux' },
  { TERM: 'vt220' },
  { TERM: 'unknown' },
  { COLORTERM: 'truecolor' },
  { COLORTERM: '24bit' },
  { COLORTERM: 'yes' },
  { TERM_PROGRAM: 'iTerm.app', TERM_PROGRAM_VERSION: '3.4.0' },
  { TERM_PROGRAM: 'iTerm.app', TERM_PROGRAM_VERSION: '2.1.0' },
  { TERM_PROGRAM: 'Apple_Terminal' },
  { CI: 'true', GITHUB_ACTIONS: 'true' },
  { CI: 'true', CIRCLECI: 'true' },
  { CI: 'true', GITLAB_CI: 'true' },
  { CI: 'true', TRAVIS: 'true' },
  { CI: 'true', BUILDKITE: 'true' },
  { CI: 'true' },
  { TEAMCITY_VERSION: '2023.11' },
  { TEAMCITY_VERSION: '9.0.1' },
];

test('agrees with getColorDepth for common environments', parity, () => {
  for (const env of agree) assert.equal(ours(env, 'linux'), nodeDepth(env, 'linux'), JSON.stringify(env));
});

test('agrees with getColorDepth on Windows builds', () => {
  for (const osRelease of ['10.0.22631', '10.0.14931', '10.0.10586']) {
    const level = colorLevel(null, { env: {}, platform: 'win32', osRelease, isTTY: true });
    const [, , build] = osRelease.split('.').map(Number);
    assert.equal(toColorDepth(level), build >= 14931 ? 24 : 8);
  }
});

/** Where the answers differ, with the reason: [env, node depth, ttyhawk depth]. */
const differ = [
  // Unknown FORCE_COLOR values force color per force-color.org; Node turns color off.
  [{ FORCE_COLOR: 'yes' }, 1, 4],
  // Numbers above 3 clamp to truecolor; Node turns color off.
  [{ FORCE_COLOR: '4' }, 1, 24],
  // An empty FORCE_COLOR is ignored like an empty NO_COLOR; Node forces 16 colors.
  [{ FORCE_COLOR: '' }, 4, 1],
  // FORCE_COLOR=true keeps the detected depth; Node pins it to 16 colors.
  [{ FORCE_COLOR: 'true', COLORTERM: 'truecolor' }, 4, 24],
  // Any *-256color TERM is 256 colors; Node only matches xterm-256*.
  [{ TERM: 'screen-256color' }, 4, 8],
  [{ TERM: 'tmux-256color' }, 4, 8],
  // TERM names and programs of modern truecolor terminals.
  [{ TERM: 'xterm-direct' }, 4, 24],
  [{ TERM: 'wezterm' }, 1, 24],
  [{ TERM: 'alacritty' }, 1, 24],
  [{ TERM_PROGRAM: 'vscode' }, 1, 24],
  [{ TERM_PROGRAM: 'ghostty' }, 1, 24],
  // CLICOLOR=1 on a TTY means basic color (bixense.com/clicolors).
  [{ CLICOLOR: '1' }, 1, 4],
  // Node trusts TMUX alone for truecolor; ttyhawk reads TERM (tmux sets it).
  [{ TMUX: '/tmp/tmux-1000/default,1,0' }, 24, 1],
  // Azure Pipelines needs TF_BUILD and AGENT_NAME in Node; TF_BUILD is enough here.
  [{ TF_BUILD: 'True' }, 1, 4],
];

test('documented differences from getColorDepth', parity, () => {
  for (const [env, node, mine] of differ) {
    assert.equal(nodeDepth(env, 'linux'), node, 'node ' + JSON.stringify(env));
    assert.equal(ours(env, 'linux'), mine, 'ttyhawk ' + JSON.stringify(env));
  }
});
