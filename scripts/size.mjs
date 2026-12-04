// Reports raw, minified and minified + gzipped size of the ESM entry.
import { readFileSync } from 'node:fs';
import { gzipSync, brotliCompressSync } from 'node:zlib';
import { minify } from './minify.mjs';

const source = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
const min = minify(source);
const kb = (n) => `${n} B`;
console.log(`raw:           ${kb(Buffer.byteLength(source))}`);
console.log(`minified:      ${kb(Buffer.byteLength(min))}`);
console.log(`min + gzip:    ${kb(gzipSync(min, { level: 9 }).length)}`);
console.log(`min + brotli:  ${kb(brotliCompressSync(min).length)}`);
