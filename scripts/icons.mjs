// Regenerates site/icons.json from glyphfox, so the website inlines every
// icon at build time and makes no icon request at runtime. glyphfox is not a
// dependency of the package: install it anywhere and pass its node_modules.
//   npm i --prefix ../scratch glyphfox@1.3.1
//   GLYPHFOX_DEPS=../scratch/node_modules node scripts/icons.mjs
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const NAMES = [
  'terminal', 'palette', 'globe', 'link', 'ruler', 'server', 'copy', 'check', 'git-branch', 'package',
  'sun', 'moon', 'zap', 'feather', 'shield', 'gauge', 'code', 'book', 'chevron-down', 'sparkles',
  'cpu', 'layers', 'cube', 'external-link', 'monitor', 'flask', 'sliders', 'circle-help', 'circle-info',
  'arrow-right', 'leaf', 'timer', 'bird', 'rotate-ccw', 'x',
];

const deps = process.env.GLYPHFOX_DEPS;
if (!deps) {
  console.error('Set GLYPHFOX_DEPS to a node_modules directory that contains glyphfox.');
  process.exit(1);
}
const require = createRequire(join(resolve(deps), 'noop.js'));
const loaded = await import(pathToFileURL(require.resolve('glyphfox')).href);
const glyphfox = loaded.toSvg ? loaded : loaded.default;
const version = require('glyphfox/package.json').version;
const icons = { _source: `glyphfox ${version}` };
for (const name of NAMES) icons[name] = glyphfox.toSvg(name, { size: 20 });
writeFileSync(new URL('../site/icons.json', import.meta.url), JSON.stringify(icons, null, 2) + '\n');
console.log(`site/icons.json: ${NAMES.length} icons`);
