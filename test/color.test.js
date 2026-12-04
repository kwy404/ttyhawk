// Color level rules. Each case injects its own env, so the host terminal
// never leaks in. References:
//   NO_COLOR        https://no-color.org (non empty value disables color)
//   FORCE_COLOR     https://force-color.org and Node's tty docs (0..3, true, false)
//   CLICOLOR(_FORCE) https://bixense.com/clicolors/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { colorLevel } from '../src/index.js';

const tty = (env, extra = {}) => colorLevel(null, { env, platform: 'linux', isTTY: true, ...extra });
const pipe = (env, extra = {}) => colorLevel(null, { env, platform: 'linux', isTTY: false, ...extra });

test('no TTY and no hint means no color', () => {
  assert.equal(pipe({ TERM: 'xterm-256color', COLORTERM: 'truecolor' }), 0);
  assert.equal(colorLevel({ isTTY: false }, { env: { TERM: 'xterm' }, platform: 'linux' }), 0);
  assert.equal(colorLevel(null, { env: { TERM: 'xterm' }, platform: 'linux' }), 0);
});

test('stream.isTTY is read when the isTTY option is absent', () => {
  assert.equal(colorLevel({ isTTY: true }, { env: { TERM: 'xterm-256color' }, platform: 'linux' }), 2);
  assert.equal(colorLevel({ isTTY: true }, { env: { TERM: 'xterm' }, platform: 'linux', isTTY: false }), 0);
});

test('NO_COLOR: any non empty value disables color (no-color.org)', () => {
  for (const value of ['1', 'true', '0', 'false', 'anything']) {
    assert.equal(tty({ NO_COLOR: value, TERM: 'xterm-256color', COLORTERM: 'truecolor' }), 0, value);
  }
});

test('NO_COLOR: an empty value is ignored', () => {
  assert.equal(tty({ NO_COLOR: '', TERM: 'xterm-256color' }), 2);
});

test('NODE_DISABLE_COLORS behaves like NO_COLOR', () => {
  assert.equal(tty({ NODE_DISABLE_COLORS: '1', TERM: 'xterm-256color' }), 0);
  assert.equal(tty({ NODE_DISABLE_COLORS: '', TERM: 'xterm-256color' }), 2);
});

test('FORCE_COLOR numeric values set the exact level, even without a TTY', () => {
  assert.equal(pipe({ FORCE_COLOR: '1' }), 1);
  assert.equal(pipe({ FORCE_COLOR: '2' }), 2);
  assert.equal(pipe({ FORCE_COLOR: '3' }), 3);
  assert.equal(tty({ FORCE_COLOR: '1', COLORTERM: 'truecolor' }), 1);
  assert.equal(pipe({ FORCE_COLOR: ' 2 ' }), 2);
});

test('FORCE_COLOR above 3 clamps to 3', () => {
  assert.equal(pipe({ FORCE_COLOR: '4' }), 3);
  assert.equal(pipe({ FORCE_COLOR: '99' }), 3);
});

test('FORCE_COLOR=0 and FORCE_COLOR=false disable color', () => {
  assert.equal(tty({ FORCE_COLOR: '0', COLORTERM: 'truecolor' }), 0);
  assert.equal(tty({ FORCE_COLOR: 'false', COLORTERM: 'truecolor' }), 0);
  assert.equal(tty({ FORCE_COLOR: 'FALSE', COLORTERM: 'truecolor' }), 0);
});

test('FORCE_COLOR=true forces color and keeps the detected depth', () => {
  assert.equal(pipe({ FORCE_COLOR: 'true' }), 1);
  assert.equal(pipe({ FORCE_COLOR: 'true', TERM: 'xterm-256color' }), 2);
  assert.equal(pipe({ FORCE_COLOR: 'true', COLORTERM: 'truecolor' }), 3);
});

test('FORCE_COLOR with another non empty value forces color (force-color.org)', () => {
  assert.equal(pipe({ FORCE_COLOR: 'yes' }), 1);
  assert.equal(pipe({ FORCE_COLOR: 'on', TERM: 'xterm-256color' }), 2);
});

test('FORCE_COLOR empty is ignored', () => {
  assert.equal(pipe({ FORCE_COLOR: '' }), 0);
  assert.equal(tty({ FORCE_COLOR: '', TERM: 'xterm' }), 1);
});

test('FORCE_COLOR wins over NO_COLOR', () => {
  assert.equal(pipe({ FORCE_COLOR: '2', NO_COLOR: '1' }), 2);
  assert.equal(pipe({ FORCE_COLOR: 'true', NO_COLOR: '1' }), 1);
  assert.equal(tty({ FORCE_COLOR: '0', NO_COLOR: '' , TERM: 'xterm'}), 0);
});

test('CLICOLOR_FORCE forces color without a TTY unless it is 0', () => {
  assert.equal(pipe({ CLICOLOR_FORCE: '1' }), 1);
  assert.equal(pipe({ CLICOLOR_FORCE: '1', TERM: 'xterm-256color' }), 2);
  assert.equal(pipe({ CLICOLOR_FORCE: '0', TERM: 'xterm' }), 0);
  assert.equal(pipe({ CLICOLOR_FORCE: '' }), 0);
});

test('NO_COLOR wins over CLICOLOR_FORCE', () => {
  assert.equal(pipe({ CLICOLOR_FORCE: '1', NO_COLOR: '1' }), 0);
});

test('CLICOLOR=0 disables color, CLICOLOR_FORCE wins over it', () => {
  assert.equal(tty({ CLICOLOR: '0', TERM: 'xterm-256color' }), 0);
  assert.equal(pipe({ CLICOLOR: '0', CLICOLOR_FORCE: '1' }), 1);
});

test('CLICOLOR=1 enables basic color on a TTY with an unknown TERM, never on a pipe', () => {
  assert.equal(tty({ CLICOLOR: '1' }), 1);
  assert.equal(tty({ CLICOLOR: '1', TERM: 'xterm-256color' }), 2);
  assert.equal(pipe({ CLICOLOR: '1' }), 0);
  assert.equal(tty({}), 0);
});

test('TERM=dumb means no color, unless forced', () => {
  assert.equal(tty({ TERM: 'dumb', COLORTERM: 'truecolor' }), 0);
  assert.equal(tty({ TERM: 'dumb', FORCE_COLOR: 'true' }), 1);
  assert.equal(tty({ TERM: 'dumb', FORCE_COLOR: '3' }), 3);
  assert.equal(colorLevel(null, { env: { TERM: 'dumb' }, platform: 'win32', isTTY: true }), 0);
});

test('COLORTERM truecolor and 24bit mean level 3, any other value level 1', () => {
  assert.equal(tty({ COLORTERM: 'truecolor' }), 3);
  assert.equal(tty({ COLORTERM: '24bit' }), 3);
  assert.equal(tty({ COLORTERM: 'TrueColor' }), 3);
  assert.equal(tty({ COLORTERM: 'yes' }), 1);
});

test('TERM patterns', () => {
  const cases = {
    'xterm-256color': 2,
    'screen-256color': 2,
    'tmux-256color': 2,
    'putty-256color': 2,
    'xterm-256': 2,
    'xterm-truecolor': 3,
    'xterm-direct': 3,
    'konsole-24bit': 3,
    'xterm-kitty': 3,
    'xterm-ghostty': 3,
    wezterm: 3,
    alacritty: 3,
    foot: 3,
    xterm: 1,
    'xterm-color': 1,
    vt100: 1,
    vt220: 1,
    screen: 1,
    tmux: 1,
    rxvt: 1,
    'rxvt-unicode': 1,
    ansi: 1,
    cygwin: 1,
    linux: 1,
    konsole: 1,
    eterm: 1,
    'XTERM': 1,
    'some-color-term': 1,
    unknown: 0,
    '': 0,
  };
  for (const [term, level] of Object.entries(cases)) assert.equal(tty({ TERM: term }), level, term);
});

test('TERM_PROGRAM and versions', () => {
  assert.equal(tty({ TERM_PROGRAM: 'iTerm.app', TERM_PROGRAM_VERSION: '3.5.0' }), 3);
  assert.equal(tty({ TERM_PROGRAM: 'iTerm.app', TERM_PROGRAM_VERSION: '2.9.2' }), 2);
  assert.equal(tty({ TERM_PROGRAM: 'iTerm.app' }), 2);
  assert.equal(tty({ TERM_PROGRAM: 'Apple_Terminal', TERM: 'xterm-256color' }), 2);
  assert.equal(tty({ TERM_PROGRAM: 'Apple_Terminal', COLORTERM: 'truecolor' }), 3);
  assert.equal(tty({ TERM_PROGRAM: 'vscode', TERM: 'xterm-256color' }), 3);
  assert.equal(tty({ TERM_PROGRAM: 'WezTerm' }), 3);
  assert.equal(tty({ TERM_PROGRAM: 'ghostty' }), 3);
  assert.equal(tty({ TERM_PROGRAM: 'Hyper', TERM: 'xterm-256color' }), 2);
});

test('Windows uses the OS build number (same thresholds as Node getColorDepth)', () => {
  const win = (osRelease, env = {}) => colorLevel(null, { env, platform: 'win32', osRelease, isTTY: true });
  assert.equal(win('10.0.22631'), 3);
  assert.equal(win('10.0.14931'), 3);
  assert.equal(win('10.0.14930'), 2);
  assert.equal(win('10.0.10586'), 2);
  assert.equal(win('10.0.10240'), 1);
  assert.equal(win('6.3.9600'), 1);
  assert.equal(win('10.0'), 1);
  assert.equal(win('garbage'), 1);
  assert.equal(win(''), 3, 'unknown release assumes a current Windows');
  assert.equal(win('6.1.7601', { WT_SESSION: 'abc' }), 3, 'Windows Terminal is truecolor');
  assert.equal(win('10.0.22631', { NO_COLOR: '1' }), 0);
  assert.equal(colorLevel(null, { env: {}, platform: 'win32', osRelease: '10.0.22631', isTTY: false }), 0);
});

test('CI providers on a TTY', () => {
  assert.equal(tty({ CI: 'true', GITHUB_ACTIONS: 'true' }), 3);
  assert.equal(tty({ CI: 'true', CIRCLECI: 'true' }), 3);
  assert.equal(tty({ CI: 'true', GITLAB_CI: 'true' }), 2);
  assert.equal(tty({ CI: 'true', TRAVIS: 'true' }), 2);
  assert.equal(tty({ BUILDKITE: 'true' }), 2);
  assert.equal(tty({ TF_BUILD: 'True' }), 1);
  assert.equal(tty({ TEAMCITY_VERSION: '2023.11.1' }), 1);
  assert.equal(tty({ TEAMCITY_VERSION: '9.1.0' }), 1);
  assert.equal(tty({ TEAMCITY_VERSION: '9.0.5' }), 0);
  assert.equal(tty({ TEAMCITY_VERSION: '8.1' }), 0);
  assert.equal(tty({ CI: 'true', JENKINS_URL: 'http://ci', BUILD_ID: '1', TERM: 'xterm' }), 1, 'falls through to TERM');
  assert.equal(tty({ CI: 'true' }), 0);
  assert.equal(tty({ CI: 'true', TERM: 'xterm-256color' }), 2);
});

test('CI without a TTY still needs forcing', () => {
  assert.equal(pipe({ CI: 'true', GITHUB_ACTIONS: 'true' }), 0);
  assert.equal(pipe({ CI: 'true', GITHUB_ACTIONS: 'true', FORCE_COLOR: 'true' }), 3);
});

test('argv flags are ignored unless argv is enabled', () => {
  assert.equal(tty({ TERM: 'xterm' }, { argv: false }), 1);
  assert.equal(colorLevel(null, { env: { TERM: 'xterm' }, platform: 'linux', isTTY: true }), 1);
});

test('argv flags (argv array)', () => {
  const a = (argv, env = { TERM: 'xterm-256color' }) => tty(env, { argv });
  assert.equal(a(['--no-color']), 0);
  assert.equal(a(['--no-colors']), 0);
  assert.equal(a(['--color=false']), 0);
  assert.equal(a(['--color=never']), 0);
  assert.equal(a(['--color=0']), 0);
  assert.equal(a(['--color=16']), 1);
  assert.equal(a(['--color=1']), 1);
  assert.equal(a(['--color=2']), 2);
  assert.equal(a(['--color=256']), 2);
  assert.equal(a(['--color=3']), 3);
  assert.equal(a(['--color=16m']), 3);
  assert.equal(a(['--color=full']), 3);
  assert.equal(a(['--color=truecolor']), 3);
  assert.equal(a(['--color=24bit']), 3);
  assert.equal(a(['--color=TrueColor']), 3);
  assert.equal(a(['--color=auto']), 2, 'auto defers to detection');
  assert.equal(a(['--color=bogus']), 2, 'unknown value is ignored');
  assert.equal(pipe({}, { argv: ['--color'] }), 1);
  assert.equal(pipe({}, { argv: ['--colors'] }), 1);
  assert.equal(pipe({}, { argv: ['--color=always'] }), 1);
  assert.equal(pipe({ TERM: 'xterm-256color' }, { argv: ['--color=true'] }), 2);
});

test('argv: the last flag wins and nothing after -- counts', () => {
  assert.equal(tty({ TERM: 'xterm' }, { argv: ['--no-color', '--color=256'] }), 2);
  assert.equal(tty({ TERM: 'xterm' }, { argv: ['--color=256', '--no-color'] }), 0);
  assert.equal(tty({ TERM: 'xterm' }, { argv: ['--', '--no-color'] }), 1);
  assert.equal(tty({ TERM: 'xterm' }, { argv: ['build', '--colorize', '--colors-off'] }), 1, 'similar names do not match');
});

test('argv flags win over the environment', () => {
  assert.equal(pipe({ NO_COLOR: '1' }, { argv: ['--color'] }), 1);
  assert.equal(tty({ FORCE_COLOR: '3' }, { argv: ['--no-color'] }), 0);
  assert.equal(pipe({ FORCE_COLOR: '0' }, { argv: ['--color=256'] }), 2);
  assert.equal(pipe({ FORCE_COLOR: '3' }, { argv: ['--color=auto'] }), 3, 'auto leaves FORCE_COLOR in charge');
});

test('argv: true reads process.argv', () => {
  const saved = process.argv;
  process.argv = [saved[0], 'script.js', '--no-color'];
  try {
    assert.equal(tty({ TERM: 'xterm' }, { argv: true }), 0);
    assert.equal(tty({ TERM: 'xterm' }), 1);
  } finally {
    process.argv = saved;
  }
});
