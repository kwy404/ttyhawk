// Defaults read from the running runtime: Node, a simulated Deno, and a
// browser like global with neither. Nothing is cached between calls, so the
// same module instance sees each simulated global.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import * as ttyhawk from '../src/index.js';

const load = async () => ttyhawk;

/** Runs fn with globalThis.process and globalThis.Deno replaced. */
async function withGlobals({ process: proc, Deno }, fn) {
  const mod = await load();
  const saved = globalThis.process;
  const hadDeno = 'Deno' in globalThis;
  const savedDeno = globalThis.Deno;
  globalThis.process = proc;
  if (Deno === undefined) delete globalThis.Deno;
  else globalThis.Deno = Deno;
  try {
    return fn(mod);
  } finally {
    globalThis.process = saved;
    if (hadDeno) globalThis.Deno = savedDeno;
    else delete globalThis.Deno;
  }
}

test('Node defaults: process.stdout, process.env and process.platform', () => {
  const r = ttyhawk.detect();
  assert.equal(r.isTTY, Boolean(process.stdout.isTTY));
  assert.equal(r.isCI, ttyhawk.isCI({ env: process.env }));
  assert.deepEqual(ttyhawk.detect(), ttyhawk.detect(process.stdout, { env: process.env, platform: process.platform }));
  assert.equal(ttyhawk.colorLevel(), ttyhawk.colorLevel(process.stdout, { env: process.env }));
  assert.equal(ttyhawk.supportsHyperlinks(), ttyhawk.supportsHyperlinks(process.stdout, { env: process.env }));
  assert.equal(ttyhawk.supportsUnicode(), ttyhawk.supportsUnicode({ env: process.env, platform: process.platform }));
  assert.equal(ttyhawk.isCI(), ttyhawk.isCI({ env: process.env }));
  assert.equal(ttyhawk.ciName(), ttyhawk.ciName({ env: process.env }));
  assert.deepEqual(ttyhawk.terminalSize(), ttyhawk.terminalSize(process.stdout, { env: process.env }));
});

test('Node default osRelease comes from os.release() when getBuiltinModule exists', async () => {
  const mod = await load();
  const expected = typeof process.getBuiltinModule === 'function' ? os.release() : '';
  const viaDefault = mod.colorLevel(null, { env: {}, platform: 'win32', isTTY: true });
  const viaExplicit = mod.colorLevel(null, { env: {}, platform: 'win32', isTTY: true, osRelease: expected });
  assert.equal(viaDefault, viaExplicit);
});

test('a browser like global: no process, no Deno', async () => {
  await withGlobals({ process: undefined, Deno: undefined }, (mod) => {
    assert.deepEqual(mod.detect(), {
      isTTY: false,
      colorLevel: 0,
      unicode: true,
      hyperlinks: false,
      columns: 80,
      rows: 24,
      isCI: false,
      ciName: null,
    });
    assert.equal(mod.colorLevel(undefined, { isTTY: true, argv: true, env: { TERM: 'xterm' } }), 1);
    assert.equal(mod.colorLevel(undefined, { isTTY: true, env: {}, platform: 'win32' }), 3, 'unknown Windows release');
  });
});

test('a Deno like global', async () => {
  const Deno = {
    build: { os: 'windows' },
    env: { toObject: () => ({ WT_SESSION: 'x', CI: 'true' }) },
    args: ['--no-color'],
    osRelease: () => '10.0.10586',
  };
  await withGlobals({ process: undefined, Deno }, (mod) => {
    assert.equal(mod.isCI(), true);
    assert.equal(mod.supportsUnicode(), true, 'windows mapped to win32, WT_SESSION read');
    assert.equal(mod.colorLevel(undefined, { isTTY: true }), 3);
    assert.equal(mod.colorLevel(undefined, { isTTY: true, argv: true }), 0, 'Deno.args read');
    assert.equal(mod.colorLevel(undefined, { isTTY: true, env: {} }), 2, 'Deno.osRelease read');
  });
  await withGlobals({ process: undefined, Deno: { build: { os: 'linux' }, env: { toObject: () => ({}) } } }, (mod) => {
    assert.equal(mod.supportsUnicode({ env: { TERM: 'linux' } }), false);
  });
});

test('Deno without --allow-env and without --allow-sys', async () => {
  const deny = () => {
    throw new Error('NotCapable');
  };
  const Deno = { build: { os: 'windows' }, env: { toObject: deny }, osRelease: deny };
  await withGlobals({ process: undefined, Deno }, (mod) => {
    assert.equal(mod.isCI(), false);
    assert.equal(mod.colorLevel(undefined, { isTTY: true }), 3, 'unreadable release assumes a current Windows');
  });
});

test('a process whose env getter throws falls back to Deno.env', async () => {
  const proc = {
    get env() {
      throw new Error('denied');
    },
    platform: 'linux',
    argv: ['node', 'x', '--color=256'],
  };
  const Deno = { env: { toObject: () => ({ GITLAB_CI: 'true' }) } };
  await withGlobals({ process: proc, Deno }, (mod) => {
    assert.equal(mod.ciName(), 'GitLab CI');
    assert.equal(mod.colorLevel(undefined, { isTTY: false, argv: true, env: {} }), 2, 'process.argv read');
  });
});

test('a process without getBuiltinModule (Node 18) reads no release', async () => {
  const proc = { env: {}, platform: 'win32', argv: 'not an array' };
  await withGlobals({ process: proc, Deno: undefined }, (mod) => {
    assert.equal(mod.colorLevel(undefined, { isTTY: true }), 3);
    assert.equal(mod.colorLevel(undefined, { isTTY: true, argv: true }), 3, 'a non array argv is ignored');
  });
  const odd = { env: {}, platform: 42 };
  await withGlobals({ process: odd, Deno: undefined }, (mod) => {
    assert.equal(mod.supportsUnicode(), true, 'a non string platform is treated as unknown');
  });
});
