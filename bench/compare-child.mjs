// One comparison scenario. See compare.mjs.
import os from 'node:os';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { join, dirname } from 'node:path';
import { readFileSync } from 'node:fs';
import { detect } from '../src/index.js';

const { env, platform, osRelease, isTTY, argv, deps } = JSON.parse(process.argv[2]);

for (const key of Object.keys(process.env)) delete process.env[key];
Object.assign(process.env, env);
Object.defineProperty(process, 'platform', { value: platform });
os.release = () => osRelease;
process.argv = [process.argv[0], 'cli.js', ...argv];

const require = createRequire(join(deps, 'noop.js'));
const versions = {};
async function load(name) {
  const entry = require.resolve(name);
  versions[name] = JSON.parse(readFileSync(join(dirname(entry), 'package.json'), 'utf8')).version;
  return import(pathToFileURL(entry).href);
}

const stream = { isTTY };
const { createSupportsColor } = await load('supports-color');
const { default: isUnicodeSupported } = await load('is-unicode-supported');
const { createSupportsHyperlinks } = await load('supports-hyperlinks');
const ciInfo = (await load('ci-info')).default;
const color = createSupportsColor(stream);

console.log(
  JSON.stringify({
    versions,
    ttyhawk: detect(stream, { env, platform, osRelease, argv }),
    supportsColor: color ? color.level : 0,
    isUnicodeSupported: isUnicodeSupported(),
    supportsHyperlinks: createSupportsHyperlinks(stream),
    ciInfo: ciInfo.isCI,
    ciName: ciInfo.name,
  }),
);
