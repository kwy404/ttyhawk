// Runs the same scenarios through ttyhawk and through supports-color,
// is-unicode-supported, supports-hyperlinks and ci-info, then prints a
// markdown table of every place where the answers differ.
//
// The other packages read process.env, process.platform and process.argv
// when they load, so each scenario runs in a fresh child process with those
// values replaced. Install them in a scratch directory first:
//   BENCH_DEPS=../scratch/node_modules node bench/compare.mjs
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const deps = process.env.BENCH_DEPS && resolve(process.env.BENCH_DEPS);
const child = fileURLToPath(new URL('./compare-child.mjs', import.meta.url));

export const scenarios = [
  ['plain xterm-256color', { TERM: 'xterm-256color' }],
  ['NO_COLOR=1', { NO_COLOR: '1', TERM: 'xterm-256color' }],
  ['NO_COLOR empty', { NO_COLOR: '', TERM: 'xterm-256color' }],
  ['FORCE_COLOR=0', { FORCE_COLOR: '0', TERM: 'xterm-256color' }],
  ['FORCE_COLOR=true, no TTY', { FORCE_COLOR: 'true', TERM: 'xterm-256color' }, { isTTY: false }],
  ['FORCE_COLOR empty, no TTY', { FORCE_COLOR: '' }, { isTTY: false }],
  ['FORCE_COLOR=yes, no TTY', { FORCE_COLOR: 'yes' }, { isTTY: false }],
  ['FORCE_COLOR=1 and NO_COLOR=1', { FORCE_COLOR: '1', NO_COLOR: '1' }],
  ['CLICOLOR_FORCE=1, no TTY', { CLICOLOR_FORCE: '1' }, { isTTY: false }],
  ['CLICOLOR=0', { CLICOLOR: '0', TERM: 'xterm-256color' }],
  ['TERM=dumb', { TERM: 'dumb' }],
  ['COLORTERM=truecolor', { COLORTERM: 'truecolor' }],
  ['TERM=xterm-direct', { TERM: 'xterm-direct' }],
  ['TERM=alacritty', { TERM: 'alacritty' }],
  ['vscode 1.95', { TERM_PROGRAM: 'vscode', TERM_PROGRAM_VERSION: '1.95.0', TERM: 'xterm-256color' }],
  ['ghostty', { TERM_PROGRAM: 'ghostty', TERM: 'xterm-ghostty' }],
  ['WezTerm', { TERM_PROGRAM: 'WezTerm', TERM_PROGRAM_VERSION: '20240203-110809-5046fc22', TERM: 'xterm-256color' }],
  ['iTerm 3.5', { TERM_PROGRAM: 'iTerm.app', TERM_PROGRAM_VERSION: '3.5.0', TERM: 'xterm-256color' }],
  ['Apple Terminal', { TERM_PROGRAM: 'Apple_Terminal', TERM: 'xterm-256color' }, { platform: 'darwin' }],
  ['Linux console', { TERM: 'linux' }],
  ['LANG=en_US.ISO-8859-1', { TERM: 'xterm', LANG: 'en_US.ISO-8859-1' }],
  ['GNOME (VTE 0.76)', { TERM: 'xterm-256color', VTE_VERSION: '7600', COLORTERM: 'truecolor' }],
  ['Windows conhost', {}, { platform: 'win32', osRelease: '10.0.19045' }],
  ['Windows Terminal', { WT_SESSION: 'x' }, { platform: 'win32', osRelease: '10.0.22631' }],
  ['Windows, GitHub Actions', { CI: 'true', GITHUB_ACTIONS: 'true' }, { platform: 'win32', osRelease: '10.0.20348', isTTY: false }],
  ['GitHub Actions', { CI: 'true', GITHUB_ACTIONS: 'true' }, { isTTY: false }],
  ['GitLab CI on a TTY', { CI: 'true', GITLAB_CI: 'true' }],
  ['Azure Pipelines', { TF_BUILD: 'True', AGENT_NAME: 'Hosted' }, { isTTY: false }],
  ['Jenkins', { JENKINS_URL: 'https://ci/', BUILD_ID: '7' }, { isTTY: false }],
  ['Vercel build', { VERCEL: '1', CI: '1' }, { isTTY: false }],
  ['Netlify build', { NETLIFY: 'true' }, { isTTY: false }],
  ['CI=false with GitHub vars', { CI: 'false', GITHUB_ACTIONS: 'true' }],
  ['--no-color flag', { TERM: 'xterm-256color' }, { argv: ['--no-color'] }],
  ['--color=256 flag, no TTY', {}, { argv: ['--color=256'], isTTY: false }],
];

function run(env, extra) {
  const payload = JSON.stringify({ env, platform: 'linux', osRelease: '6.8.0', isTTY: true, argv: [], deps, ...extra });
  const result = spawnSync(process.execPath, [child, payload], { encoding: 'utf8', env: {} });
  if (result.status !== 0) throw new Error(result.stderr);
  return JSON.parse(result.stdout);
}

if (!deps) {
  console.error('Set BENCH_DEPS to a node_modules directory with the packages to compare.');
  process.exit(1);
}

const fields = [
  ['colorLevel', 'supportsColor', 'supports-color'],
  ['unicode', 'isUnicodeSupported', 'is-unicode-supported'],
  ['hyperlinks', 'supportsHyperlinks', 'supports-hyperlinks'],
  ['isCI', 'ciInfo', 'ci-info isCI'],
  ['ciName', 'ciName', 'ci-info name'],
];

const rows = [];
let versions;
for (const [label, env, extra = {}] of scenarios) {
  const r = run(env, extra);
  versions = r.versions;
  for (const [ours, theirs, name] of fields) {
    if (r.ttyhawk[ours] !== r[theirs]) rows.push({ label, name, theirs: JSON.stringify(r[theirs]), ours: JSON.stringify(r.ttyhawk[ours]) });
  }
}
console.log(`Compared ${scenarios.length} scenarios with ${Object.entries(versions).map(([k, v]) => `${k} ${v}`).join(', ')} on Node ${process.version}.\n`);
console.log('| Scenario | Check | Other package | ttyhawk |\n| --- | --- | --- | --- |');
console.log(rows.map((r) => `| ${r.label} | ${r.name} | ${r.theirs} | ${r.ours} |`).join('\n'));
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ node: process.version, versions, scenarios: scenarios.length, rows }));
}
