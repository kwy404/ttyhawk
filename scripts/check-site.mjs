// Static checks for the generated website, no browser needed:
// tag balance, unique ids, allowed external hosts, no dashes the style guide
// bans, and a syntax check of the inlined module script with `node --check`.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const pages = ['index.html', 'pt/index.html', 'es/index.html', 'ja/index.html', '404.html'];
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const ALLOWED = [/^https:\/\/cdn\.jsdelivr\.net\/npm\/(monsooncss|voodoojs)@/, /^https:\/\/fonts\.(googleapis|gstatic)\.com/];
let failures = 0;
const fail = (page, msg) => {
  failures++;
  console.error(`${page}: ${msg}`);
};

for (const page of pages) {
  const html = readFileSync(new URL(`../docs/${page}`, import.meta.url), 'utf8');
  // Strip script, style and svg internals before checking structure.
  const body = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, '<$1></$1>').replace(/<!--[\s\S]*?-->/g, '');
  const stack = [];
  for (const m of body.matchAll(/<\/?([a-zA-Z][\w-]*)\b[^>]*?(\/?)>/g)) {
    const [tag, rawName, selfClose] = m;
    const name = rawName.toLowerCase();
    if (tag.startsWith('</')) {
      const top = stack.pop();
      if (top !== name) {
        fail(page, `expected </${top}> but found </${name}> near ${body.slice(Math.max(0, m.index - 80), m.index).replace(/\s+/g, ' ')}`);
        break;
      }
    } else if (!VOID.has(name) && !selfClose) stack.push(name);
  }
  if (stack.length) fail(page, `unclosed tags: ${stack.join(', ')}`);

  const ids = [...body.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dup.length) fail(page, `duplicate ids: ${[...new Set(dup)].join(', ')}`);

  for (const m of html.matchAll(/<(?:script|link)\b[^>]*(?:src|href)="(https?:[^"]+)"/g)) {
    const url = m[1];
    if (m[0].includes('rel="canonical"') || m[0].includes('rel="alternate"')) continue;
    if (!ALLOWED.some((re) => re.test(url))) fail(page, `external resource not allowed: ${url}`);
  }
  if (/[\u2013\u2014\u2015]/.test(html)) fail(page, 'contains an en or em dash');
  if (!/<html lang="/.test(html)) fail(page, 'missing html lang');

  const module = /<script type="module">([\s\S]*?)<\/script>/.exec(html);
  if (page !== '404.html') {
    if (!module) fail(page, 'missing module script');
    else {
      const dir = mkdtempSync(join(tmpdir(), 'ttyhawk-site-'));
      const file = join(dir, 'module.mjs');
      writeFileSync(file, module[1]);
      try {
        execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
      } catch (error) {
        fail(page, `module script syntax error: ${error.stderr}`);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  }
}
if (failures) process.exit(1);
console.log(`site ok: ${pages.length} pages checked`);
