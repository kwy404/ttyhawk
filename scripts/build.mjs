// Builds dist/index.cjs from src/index.js. The source only uses
// `export function` and `export const`, so a line based rewrite is enough.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const source = readFileSync(new URL('src/index.js', root), 'utf8');
const names = [];
const body = source.replace(/^export (function|const) ([A-Za-z_$][\w$]*)/gm, (_, kind, name) => {
  names.push(name);
  return `${kind} ${name}`;
});
if (/^export /m.test(body)) throw new Error('build: unsupported export form in src/index.js');

const out = `'use strict';\n${body}\nmodule.exports = { ${names.join(', ')} };\n`;
mkdirSync(new URL('dist/', root), { recursive: true });
writeFileSync(new URL('dist/index.cjs', root), out);
console.log(`dist/index.cjs: ${names.length} exports`);
