// OSC 8 hyperlinks: https://gist.github.com/egmontkob/eb114294efbcd5adb1944c9f3cb5feda
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { supportsHyperlinks } from '../src/index.js';

const tty = (env, extra = {}) => supportsHyperlinks(null, { env, platform: 'linux', isTTY: true, ...extra });
const pipe = (env, extra = {}) => supportsHyperlinks(null, { env, platform: 'linux', isTTY: false, ...extra });

test('FORCE_HYPERLINK overrides everything', () => {
  assert.equal(pipe({ FORCE_HYPERLINK: '1' }), true);
  assert.equal(pipe({ FORCE_HYPERLINK: 'true' }), true);
  assert.equal(tty({ FORCE_HYPERLINK: '0', TERM_PROGRAM: 'ghostty' }), false);
  assert.equal(tty({ FORCE_HYPERLINK: 'false', TERM_PROGRAM: 'ghostty' }), false);
  assert.equal(tty({ FORCE_HYPERLINK: '', TERM_PROGRAM: 'ghostty' }), true, 'empty is ignored');
  assert.equal(pipe({ FORCE_HYPERLINK: '1' }, { argv: ['--no-hyperlink'] }), true);
});

test('argv flags when enabled', () => {
  assert.equal(pipe({}, { argv: ['--hyperlink'] }), true);
  assert.equal(pipe({}, { argv: ['--hyperlinks'] }), true);
  assert.equal(pipe({}, { argv: ['--hyperlink=always'] }), true);
  assert.equal(pipe({}, { argv: ['--hyperlink=1'] }), true);
  assert.equal(tty({ TERM_PROGRAM: 'ghostty' }, { argv: ['--no-hyperlink'] }), false);
  assert.equal(tty({ TERM_PROGRAM: 'ghostty' }, { argv: ['--no-hyperlinks'] }), false);
  assert.equal(tty({ TERM_PROGRAM: 'ghostty' }, { argv: ['--hyperlink=never'] }), false);
  assert.equal(tty({ TERM_PROGRAM: 'ghostty' }, { argv: ['--hyperlink=0'] }), false);
  assert.equal(tty({ TERM_PROGRAM: 'ghostty' }, { argv: ['--hyperlink=auto'] }), true);
  assert.equal(pipe({}, { argv: ['--hyperlink=auto'] }), false);
  assert.equal(tty({ TERM_PROGRAM: 'ghostty' }, { argv: false }), true);
});

test('no TTY or TERM=dumb means no hyperlinks', () => {
  assert.equal(pipe({ TERM_PROGRAM: 'ghostty' }), false);
  assert.equal(tty({ TERM: 'dumb', WT_SESSION: '1' }), false);
});

test('Windows Terminal supports them, plain Windows consoles do not', () => {
  assert.equal(supportsHyperlinks(null, { env: { WT_SESSION: 'x' }, platform: 'win32', isTTY: true }), true);
  assert.equal(supportsHyperlinks(null, { env: {}, platform: 'win32', isTTY: true }), false);
  assert.equal(supportsHyperlinks(null, { env: { TERM: 'xterm-kitty' }, platform: 'win32', isTTY: true }), false);
  assert.equal(
    supportsHyperlinks(null, { env: { TERM_PROGRAM: 'vscode', TERM_PROGRAM_VERSION: '1.95.0' }, platform: 'win32', isTTY: true }),
    true,
  );
});

test('CI log viewers do not render OSC 8', () => {
  assert.equal(tty({ CI: 'true', TERM_PROGRAM: 'ghostty' }), false);
  assert.equal(tty({ GITHUB_ACTIONS: 'true', TERM: 'xterm-kitty' }), false);
});

test('TERM_PROGRAM with versions', () => {
  const p = (name, v) => tty({ TERM_PROGRAM: name, TERM_PROGRAM_VERSION: v });
  assert.equal(p('iTerm.app', '3.1.0'), true);
  assert.equal(p('iTerm.app', '3.0.15'), false);
  assert.equal(p('iTerm.app', '4.0'), true);
  assert.equal(p('iTerm.app', '2.9'), false);
  assert.equal(p('WezTerm', '20240203-110809-5046fc22'), true);
  assert.equal(p('WezTerm', '20200620-160318-e00b076c'), true);
  assert.equal(p('WezTerm', '20200607-144723-74889cd4'), false);
  assert.equal(p('vscode', '1.72.0'), true);
  assert.equal(p('vscode', '1.71.2'), false);
  assert.equal(p('vscode', '2.0.0'), true);
  assert.equal(p('vscode', undefined), false);
  assert.equal(p('ghostty', '1.1.0'), true);
  assert.equal(p('Apple_Terminal', '455'), false);
});

test('VTE based terminals from 0.50.1', () => {
  assert.equal(tty({ VTE_VERSION: '7600' }), true);
  assert.equal(tty({ VTE_VERSION: '5001' }), true);
  assert.equal(tty({ VTE_VERSION: '5000' }), false);
  assert.equal(tty({ VTE_VERSION: '4803' }), false);
  assert.equal(tty({ VTE_VERSION: '0.50.0' }), false);
  assert.equal(tty({ VTE_VERSION: '0.50.1' }), true);
  assert.equal(tty({ VTE_VERSION: '0.76' }), true);
});

test('TERM names of terminals with OSC 8', () => {
  for (const term of ['xterm-kitty', 'xterm-ghostty', 'wezterm', 'alacritty', 'foot']) assert.equal(tty({ TERM: term }), true, term);
  for (const term of ['xterm', 'xterm-256color', 'screen', '']) assert.equal(tty({ TERM: term }), false, term);
  assert.equal(tty({}), false);
});

test('hyperlinks do not depend on color settings', () => {
  assert.equal(tty({ NO_COLOR: '1', TERM_PROGRAM: 'ghostty' }), true);
});
