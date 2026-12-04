import { test } from 'node:test';
import assert from 'node:assert/strict';
import { supportsUnicode } from '../src/index.js';

const unix = (env) => supportsUnicode({ env, platform: 'linux' });
const win = (env) => supportsUnicode({ env, platform: 'win32' });

test('Unix terminals support unicode by default', () => {
  assert.equal(unix({}), true);
  assert.equal(unix({ TERM: 'xterm-256color' }), true);
  assert.equal(supportsUnicode({ env: {}, platform: 'darwin' }), true);
});

test('the Linux kernel console does not', () => {
  assert.equal(unix({ TERM: 'linux' }), false);
  assert.equal(unix({ TERM: 'linux', LANG: 'en_US.UTF-8' }), false);
});

test('an explicit non UTF-8 charset in the locale turns unicode off', () => {
  assert.equal(unix({ LANG: 'en_US.ISO-8859-1' }), false);
  assert.equal(unix({ LANG: 'ja_JP.eucJP' }), false);
  assert.equal(unix({ LANG: 'en_US.UTF-8' }), true);
  assert.equal(unix({ LANG: 'C.utf8' }), true);
  assert.equal(unix({ LANG: 'de_DE.UTF-8@euro' }), true);
  assert.equal(unix({ LANG: 'de_DE.ISO-8859-15@euro' }), false);
  assert.equal(unix({ LANG: 'C' }), true, 'no charset means no opinion');
  assert.equal(unix({ LANG: 'POSIX' }), true);
});

test('locale precedence is LC_ALL, then LC_CTYPE, then LANG', () => {
  assert.equal(unix({ LC_ALL: 'en_US.ISO-8859-1', LANG: 'en_US.UTF-8' }), false);
  assert.equal(unix({ LC_CTYPE: 'en_US.UTF-8', LANG: 'en_US.ISO-8859-1' }), true);
  assert.equal(unix({ LC_ALL: '', LC_CTYPE: 'en_US.ISO-8859-1' }), false);
});

test('classic Windows consoles do not support unicode', () => {
  assert.equal(win({}), false);
  assert.equal(win({ TERM: 'xterm' }), false);
});

test('modern Windows terminals do', () => {
  assert.equal(win({ WT_SESSION: '1b2c' }), true);
  assert.equal(win({ TERMINUS_SUBLIME: '1' }), true);
  assert.equal(win({ ConEmuTask: '{cmd::Cmder}' }), true);
  assert.equal(win({ ConEmuTask: '{cmd}' }), false);
  assert.equal(win({ TERM_PROGRAM: 'vscode' }), true);
  assert.equal(win({ TERM_PROGRAM: 'Terminus-Sublime' }), true);
  assert.equal(win({ TERM_PROGRAM: 'WezTerm' }), true);
  assert.equal(win({ TERM: 'xterm-256color' }), true);
  assert.equal(win({ TERM: 'alacritty' }), true);
  assert.equal(win({ TERM: 'rxvt-unicode' }), true);
  assert.equal(win({ TERM: 'rxvt-unicode-256color' }), true);
  assert.equal(win({ TERMINAL_EMULATOR: 'JetBrains-JediTerm' }), true);
});

test('CI log viewers on Windows runners render unicode', () => {
  assert.equal(win({ GITHUB_ACTIONS: 'true' }), true);
  assert.equal(win({ CI: 'true' }), true);
  assert.equal(win({ CI: 'false', GITHUB_ACTIONS: 'true' }), false);
});
