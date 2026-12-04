// The website inlines a minified copy of src/index.js. This checks that the
// minified copy behaves exactly like the source on many random inputs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { minify } from '../scripts/minify.mjs';
import * as source from '../src/index.js';

test('minified source matches the original', async () => {
  const code = minify(readFileSync(new URL('../src/index.js', import.meta.url), 'utf8'));
  assert.ok(!/\/\*|^\s*\/\//m.test(code.replace(/'[^']*'/g, '')), 'comments removed');
  const dir = mkdtempSync(join(tmpdir(), 'ttyhawk-'));
  try {
    const file = join(dir, 'min.mjs');
    writeFileSync(file, code);
    const min = await import(pathToFileURL(file).href);
    assert.deepEqual(Object.keys(min).sort(), Object.keys(source).sort());
    let seed = 99;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const keys = ['TERM', 'COLORTERM', 'TERM_PROGRAM', 'TERM_PROGRAM_VERSION', 'FORCE_COLOR', 'NO_COLOR', 'CLICOLOR', 'CLICOLOR_FORCE', 'CI', 'GITHUB_ACTIONS', 'TEAMCITY_VERSION', 'VTE_VERSION', 'WT_SESSION', 'LANG', 'FORCE_HYPERLINK', 'COLUMNS'];
    const values = ['', '0', '1', '3', 'true', 'false', 'xterm-256color', 'truecolor', 'iTerm.app', 'vscode', '3.1.0', '9.1', '5001', 'en_US.ISO-8859-1', 'dumb', '120'];
    for (let i = 0; i < 2000; i++) {
      const env = {};
      for (const k of keys) if (rand() < 0.3) env[k] = values[Math.floor(rand() * values.length)];
      const options = { env, platform: rand() < 0.3 ? 'win32' : 'linux', osRelease: '10.0.10586', isTTY: rand() < 0.7, argv: rand() < 0.2 ? ['--color=256', '--hyperlink'] : undefined };
      assert.deepEqual(min.detect(null, options), source.detect(null, options), JSON.stringify(options));
    }
    assert.throws(() => min.toColorDepth(9), RangeError);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
