// Renders docs/og.svg to docs/og.png (1200x630) with a locally installed
// Chromium based browser, because many link previews ignore SVG images.
// Set BROWSER to the browser binary if it is not in a default location.
//   node scripts/og-png.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const candidates = [
  process.env.BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
].filter(Boolean);
const browser = candidates.find((p) => existsSync(p));
if (!browser) throw new Error('og-png: no Chromium based browser found, set BROWSER');

const svg = fileURLToPath(new URL('../docs/og.svg', import.meta.url));
const png = fileURLToPath(new URL('../docs/og.png', import.meta.url));
const profile = mkdtempSync(join(tmpdir(), 'og-'));
try {
  execFileSync(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${profile}`, '--window-size=1200,630', '--default-background-color=00000000', `--screenshot=${png}`, pathToFileURL(svg).href], { stdio: 'ignore' });
} finally {
  rmSync(profile, { recursive: true, force: true });
}
console.log('docs/og.png written');
