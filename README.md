<p align="center"><a href="https://github.com/sponsors/kwy404"><img src="https://img.shields.io/badge/Sponsor-kwy404-EA4AAA?style=for-the-badge&logo=githubsponsors&logoColor=white" alt="Sponsor kwy404 on GitHub"></a></p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.svg">
  <img src="assets/banner-light.svg" alt="ttyhawk: know what the terminal can do, in one tiny call" width="100%">
</picture>

**English** | [Português](i18n/README.pt.md) | [Español](i18n/README.es.md) | [日本語](i18n/README.ja.md)

[![npm version](https://img.shields.io/npm/v/ttyhawk?color=f6a823&label=npm)](https://www.npmjs.com/package/ttyhawk)
[![bundle size](https://img.shields.io/bundlejs/size/ttyhawk?color=34e3a4)](https://bundlejs.com/?q=ttyhawk)
[![CI](https://github.com/kwy404/ttyhawk/actions/workflows/ci.yml/badge.svg)](https://github.com/kwy404/ttyhawk/actions/workflows/ci.yml)
[![license](https://img.shields.io/badge/license-MIT-c4501b)](LICENSE)

**ttyhawk** detects what a terminal supports in Node.js, Bun and Deno: color level (16 colors, 256 colors or truecolor), unicode, clickable hyperlinks (OSC 8), CI environment and terminal size, with zero dependencies.

Every CLI asks the same questions before it prints: can I use color, and how much? Will a check mark render or turn into a question mark? Can I print a clickable link? Am I in CI? Today that takes four packages with four slightly different rulebooks, all of them reading the global `process.env`, some deciding once at import time. **ttyhawk** answers all of it in one call, follows the `NO_COLOR`, `FORCE_COLOR` and `CLICOLOR` conventions to the letter, lets you inject `env` and `argv` so every rule is testable, and runs on Node, Bun, Deno and in the browser with zero dependencies, in about 2.6 kB gzipped.

Website and live playground: https://kwy404.github.io/ttyhawk/

## Install

```sh
npm install ttyhawk
```

```js
import { detect } from 'ttyhawk';        // ESM
const { detect } = require('ttyhawk');   // CommonJS
```

Deno: `import { detect } from 'npm:ttyhawk';`

## Quick start

```js
import { detect } from 'ttyhawk';

console.log(detect());
// {
//   isTTY: true,
//   colorLevel: 3,      // 0 none, 1 basic 16, 2 256 colors, 3 truecolor
//   unicode: true,
//   hyperlinks: true,
//   columns: 120,
//   rows: 34,
//   isCI: false,
//   ciName: null
// }
```

Check the stream you actually write to:

```js
import { colorLevel, supportsHyperlinks, supportsUnicode } from 'ttyhawk';

const level = colorLevel(process.stderr);
const tick = supportsUnicode() ? '\u2714' : 'v';
const link = (text, url) =>
  supportsHyperlinks(process.stderr) ? `\x1b]8;;${url}\x07${text}\x1b]8;;\x07` : `${text} (${url})`;
```

Test your CLI under any terminal without touching `process.env`:

```js
import { detect } from 'ttyhawk';

detect(null, {
  env: { TERM: 'xterm-256color', NO_COLOR: '1' },
  platform: 'linux',
  isTTY: true,
}).colorLevel; // 0
```

## API

Every function reads the current runtime by default and accepts the same
options to replace any input. Nothing is computed at import time, and nothing
is cached except the OS release string.

### Options

| Option | Type | Default | Meaning |
| --- | --- | --- | --- |
| `env` | `Record<string, string \| undefined>` | `process.env`, `Deno.env`, or `{}` in a browser | Environment to read. |
| `argv` | `boolean \| string[]` | `false` | `true` reads `--color` style flags from `process.argv.slice(2)` (or `Deno.args`). An array is used as the argument list. Off by default so a library never reacts to flags meant for the host program. |
| `platform` | `string` | `process.platform` (or from `Deno.build.os`) | Platform name, `win32` enables the Windows rules. |
| `osRelease` | `string` | `os.release()` when readable | Used for the Windows build number. |
| `isTTY` | `boolean` | `stream.isTTY` | Overrides the stream's TTY flag. |

### `detect(stream?, options?)`

Returns `{ isTTY, colorLevel, unicode, hyperlinks, columns, rows, isCI, ciName }`.
`stream` defaults to `process.stdout`; pass `process.stderr` if that is where you write, or `null` to judge the environment alone (then `isTTY` comes from the option, default `false`).

### `colorLevel(stream?, options?)`

Returns `0`, `1`, `2` or `3`: no color, 16 colors, 256 colors, truecolor.

### `supportsUnicode(options?)`

Returns `true` when unicode symbols (box drawing, check marks, braille spinners) render. It does not depend on the stream, because piping UTF-8 into a file keeps it intact. Accepts `env` and `platform`.

### `supportsHyperlinks(stream?, options?)`

Returns `true` when the terminal renders [OSC 8 hyperlinks](https://gist.github.com/egmontkob/eb114294efbcd5adb1944c9f3cb5feda).

### `isCI(options?)` and `ciName(options?)`

`isCI` returns `true` inside continuous integration. `ciName` returns the provider (`'GitHub Actions'`, `'GitLab CI'`, `'CircleCI'`, `'Travis CI'`, `'Buildkite'`, `'Azure Pipelines'`, `'Jenkins'`, `'TeamCity'`, `'Bitbucket Pipelines'`, `'Vercel'`, `'Netlify'`) or `null`. Accept `env`.

### `terminalSize(stream?, options?)`

Returns `{ columns, rows }` from `stream.columns` and `stream.rows`, then `stream.getWindowSize()`, then the `COLUMNS` and `LINES` variables, then 80 by 24.

### `toColorDepth(level)` and `fromColorDepth(depth)`

Convert between a level and the bit depth returned by Node's [`writeStream.getColorDepth()`](https://nodejs.org/api/tty.html#writestreamgetcolordepthenv): `0` is `1`, `1` is `4`, `2` is `8`, `3` is `24`. Both throw a `RangeError` for any other value, for example `ttyhawk: color level must be 0, 1, 2 or 3, got 4`.

No function throws for odd input otherwise: a missing stream, an env getter that throws (Deno without `--allow-env`) or an unreadable OS release all fall back to safe answers.

## Behavior notes and spec references

### Color precedence

The first rule that applies wins.

1. **Command line flags**, only with `argv`. `--no-color`, `--no-colors`, `--color=false`, `--color=never` and `--color=0` turn color off. `--color=16`, `--color=256` and `--color=16m` (also `full`, `truecolor`, `24bit`, `1`, `2`, `3`) set the level. `--color`, `--colors`, `--color=true` and `--color=always` force color on. `--color=auto` and unknown values defer to the rules below. The last flag before `--` wins.
2. **`FORCE_COLOR`** ([force-color.org](https://force-color.org)). `0` or `false` turns color off. `1`, `2`, `3` set that exact level, larger numbers clamp to `3`. `true` and any other non empty value force color on at the detected depth (at least `1`). An empty value is ignored. FORCE_COLOR wins over NO_COLOR, as in Node.
3. **`NO_COLOR`** ([no-color.org](https://no-color.org)) and **`NODE_DISABLE_COLORS`**: any non empty value turns color off. Empty values are ignored.
4. **`CLICOLOR_FORCE`** ([bixense.com/clicolors](https://bixense.com/clicolors/)): any non empty value other than `0` forces color on at the detected depth.
5. **`CLICOLOR=0`** turns color off.
6. **Not a TTY**: no color, unless one of the rules above forced it.
7. **`TERM=dumb`**: no color (or `1` when forced).
8. **Windows**: `WT_SESSION` (Windows Terminal) is truecolor. Otherwise the build number decides, with the same thresholds as Node: build 14931 or later is truecolor, 10586 or later is 256 colors, older is 16 colors. If the release cannot be read (Node 18 with ESM, Deno without `--allow-sys`), a current Windows is assumed.
9. **CI**: GitHub Actions and CircleCI are truecolor; GitLab CI, Travis CI and Buildkite are 256 colors; Azure Pipelines is 16 colors (the same table as Node). TeamCity 9.1 and later is 16 colors, older is none. Other providers fall through to the terminal rules.
10. **`COLORTERM=truecolor`** or **`24bit`**: truecolor.
11. **`TERM_PROGRAM`**: `iTerm.app` is truecolor from version 3 (256 colors before), `Apple_Terminal` is 256 colors, `vscode`, `WezTerm` and `ghostty` are truecolor.
12. **`TERM`**: `xterm-kitty`, `xterm-ghostty`, `wezterm`, `alacritty`, `foot` and names ending in `-truecolor`, `-24bit` or `-direct` are truecolor. Names ending in `-256color` or `-256` are 256 colors. Names starting with `xterm`, `screen`, `tmux`, `vt100` to `vt299`, `rxvt`, `ansi`, `cygwin`, `linux`, `konsole`, `putty`, `eterm`, or containing `color`, are 16 colors.
13. **Any other `COLORTERM` value**, or **`CLICOLOR`** set to something other than `0`: 16 colors.
14. Otherwise: no color.

### Unicode

- Outside Windows, unicode is on, except on the Linux kernel console (`TERM=linux`) and when the locale (`LC_ALL`, then `LC_CTYPE`, then `LANG`) names a charset other than UTF-8, such as `en_US.ISO-8859-1`. A locale without a charset (`C`, `POSIX`) gives no opinion.
- On Windows, unicode is on in Windows Terminal (`WT_SESSION`), VS Code, WezTerm, Terminus, Cmder (`ConEmuTask={cmd::Cmder}`), JetBrains terminals, terminals that set `TERM` to `xterm-256color`, `alacritty` or `rxvt-unicode`, and in CI (log viewers are web pages). The classic console is off.

### Hyperlinks

1. `FORCE_HYPERLINK`: `0` or `false` off, any other non empty value on.
2. With `argv`: `--no-hyperlink(s)`, `--hyperlink=false|never|0` off; `--hyperlink(s)`, `--hyperlink=true|always|1` on.
3. Not a TTY, or `TERM=dumb`: off.
4. Windows Terminal: on. CI: off.
5. `TERM_PROGRAM`: iTerm 3.1 and later, WezTerm builds from 20200620, VS Code 1.72 and later, ghostty: on. Apple Terminal: off.
6. Other Windows consoles: off.
7. VTE terminals (GNOME Terminal, Tilix and others) from `VTE_VERSION` 0.50.1: on. 0.50.0 is reported to crash.
8. `TERM` of kitty, ghostty, WezTerm, Alacritty or foot: on. Otherwise off.

Hyperlinks do not depend on the color level: `NO_COLOR` is about color, and an OSC 8 sequence prints no color.

### CI

`CI=false` or `CI=0` turns CI detection off entirely, even when provider variables are set. Otherwise providers are checked in this order: `GITHUB_ACTIONS`, `GITLAB_CI`, `CIRCLECI`, `TRAVIS`, `BUILDKITE`, `TF_BUILD` (Azure Pipelines), `JENKINS_URL` together with `BUILD_ID`, `TEAMCITY_VERSION`, `BITBUCKET_COMMIT`, `VERCEL` or `NOW_BUILDER`, `NETLIFY`. Any non empty `CI` or `CONTINUOUS_INTEGRATION` counts as CI with `ciName` `null`. Note that Vercel and Netlify also set their variable in serverless functions at runtime, not only during builds.

### Relation to Node's getColorDepth

Node's `tty.WriteStream#getColorDepth(env)` answers the color question for a stream that is already a TTY. `toColorDepth(colorLevel(stream))` gives the same number for the common cases; `test/depth.test.js` checks 32 environments for agreement on Node 24 and pins these differences:

| Environment | Node | ttyhawk | Why |
| --- | --- | --- | --- |
| `FORCE_COLOR=yes` | 1 bit | 4 bit | force-color.org: any non empty value forces color |
| `FORCE_COLOR=4` | 1 bit | 24 bit | numbers above 3 clamp |
| `FORCE_COLOR=` (empty) | 4 bit | ignored | empty values are ignored, as with NO_COLOR |
| `FORCE_COLOR=true` with `COLORTERM=truecolor` | 4 bit | 24 bit | forcing keeps the detected depth |
| `TERM=screen-256color`, `tmux-256color` | 4 bit | 8 bit | every `-256color` TERM, not only xterm |
| `TERM=xterm-direct`, `wezterm`, `alacritty` | 4 or 1 bit | 24 bit | truecolor terminals by TERM name |
| `TERM_PROGRAM=vscode`, `ghostty` | 1 bit | 24 bit | truecolor terminals by program |
| `CLICOLOR=1` | 1 bit | 4 bit | bixense.com/clicolors |
| `TMUX` set, no TERM | 24 bit | 4 bit | tmux sets TERM itself; TMUX alone says nothing about the outer terminal |
| `TF_BUILD` without `AGENT_NAME` | 1 bit | 4 bit | Azure Pipelines detected by `TF_BUILD` alone |

Unlike `getColorDepth`, `colorLevel` also checks that the stream is a TTY, reads `CLICOLOR` and the command line, and works without a stream.

## Benchmarks

`npm run bench` (with the other packages installed in a scratch directory, see CONTRIBUTING.md). Median of 5 runs after warmup, operations per second, every library reading the same values from `process.env` unless noted. Node v24.16.0, AMD Ryzen 7 7800X3D, Windows 10 (19045).

| Color level | ops/s |
| --- | ---: |
| ttyhawk `colorLevel` (env object) | 1,520,363 |
| ttyhawk `colorLevel` (process.env) | 159,164 |
| node `getColorDepth` (process.env) | 481,718 |
| supports-color 11.0.0 | 376,807 |

| Unicode | ops/s |
| --- | ---: |
| ttyhawk `supportsUnicode` | 171,826 |
| is-unicode-supported 2.1.0 | 219,912 |

| Hyperlinks | ops/s |
| --- | ---: |
| ttyhawk `supportsHyperlinks` | 66,635 |
| supports-hyperlinks 5.0.0 | 109,802 |

| Everything | ops/s |
| --- | ---: |
| ttyhawk `detect` | 47,672 |

Honest reading: on Windows every `process.env` read costs about 0.6 microseconds, and ttyhawk reads more variables than Node and the single purpose packages because it follows more rules (CLICOLOR, locales, CI providers, Windows Terminal), so it is slower per call with `process.env`. With a plain env object it is the fastest by far. Detection is meant to run once at startup, where a single call costs a few microseconds either way; in a hot loop, call it once and keep the result.

## Size

Measured on `src/index.js`, the ESM entry (`npm run size` uses a whitespace only minifier; the terser figure uses terser 5.51 with mangling, installed outside the repository):

| | bytes |
| --- | ---: |
| source | 18,028 |
| minified (terser) | 6,218 |
| minified + gzip (terser) | **2,664** |
| minified + brotli (terser) | 2,442 |
| minified + gzip (`npm run size`) | 3,073 |

Zero dependencies, `sideEffects: false`, every export is a named function and tree shakes.

## Compatibility

| Runtime | Status |
| --- | --- |
| Node 18, 20, 22, 24 | Tested in CI on Linux; Node 24 also on Windows and macOS |
| Bun 1.x | Smoke tested in CI |
| Deno 2 | Smoke tested in CI, with and without `--allow-env` and `--allow-sys` |
| Browsers | Works, reports no TTY and no color unless you pass options |

On Node before 20.16 the ESM build cannot read `os.release()` without a top level import (it uses `process.getBuiltinModule`), so it assumes a current Windows unless you pass `osRelease`. The CommonJS build has the same behavior.

## Why not X

All four packages below are excellent and widely used; ttyhawk was compared against the versions shown by running 34 scenarios through each in a fresh process (`npm run compare`).

- **supports-color 11.0.0** only answers the color question. It reads the global `process.env` and reads `--color` flags from `process.argv` when it loads, so tests have to mutate globals and re-import. It does not read `NO_COLOR` or `CLICOLOR`. Results differ for: `NO_COLOR=1` (it reports 256 colors, ttyhawk 0), `CLICOLOR=0` (2 vs 0), `CLICOLOR_FORCE=1` without a TTY (0 vs 1), `FORCE_COLOR=yes` without a TTY (0 vs 1), an empty `FORCE_COLOR` without a TTY (1 vs 0), `TERM=xterm-direct` (1 vs 3), `TERM=alacritty` (0 vs 3), VS Code and WezTerm without `COLORTERM` (2 vs 3), GitLab CI on a TTY (1 vs 2), Azure Pipelines without a TTY (1 vs 0, it colors Azure output even when piped) and `CI=false` with GitHub variables (3 vs 0).
- **is-unicode-supported 2.1.0** returns `true` everywhere outside Windows except `TERM=linux`. ttyhawk also honors an explicit non UTF-8 locale (`LANG=en_US.ISO-8859-1`) and treats CI on Windows runners as unicode capable.
- **supports-hyperlinks 5.0.0** depends on supports-color and has-flag and always reads command line flags. It returns `false` for Alacritty when supports-color sees no color (`TERM=alacritty` alone) and `true` on Netlify. ttyhawk treats CI log viewers, Netlify included, as not rendering OSC 8.
- **ci-info 4.5.0** knows many more providers (55 in its vendor list) and PR detection; use it if you need those. It evaluates once at load time, names Netlify `Netlify CI`, and treats more variables (`BUILD_NUMBER`, `RUN_ID` and others) as generic CI signals. For the eleven providers ttyhawk lists, both detect the same CI in every scenario tested; only the Netlify name differs.

Pick ttyhawk when you want one consistent rulebook for all of these questions, injectable inputs for tests, and no dependencies.

## FAQ

**Why is `colorLevel` 0 in my CI logs?** CI runners do not attach a TTY to your process. Set `FORCE_COLOR=1` (or `2`, `3`) in the job, as most CI setups already do for other tools.

**Does `FORCE_COLOR` really beat `NO_COLOR`?** Yes, as in Node. `NO_COLOR` is a user wide preference, `FORCE_COLOR` is usually set for one job or one command, so the more specific setting wins. Command line flags beat both.

**Why are flags off by default?** A library that sniffs `process.argv` reacts to flags meant for someone else (`mytool --no-color` passes through to every dependency). Pass `argv: true` in your CLI entry point only.

**Can I use it in the browser?** Yes. Without options it reports no TTY, no color and an 80 by 24 size, which is right for a page. The website's playground runs the real library in the browser with simulated environments.

**Does it emit ANSI codes?** No. It only detects. Pair it with any color library, or write the escape codes yourself.

## Website

The website is built with [Monsoon](https://github.com/kwy404/monsoon), [Voodoo.js](https://github.com/kwy404/Voodoo.js) and [glyphfox](https://github.com/kwy404/glyphfox), and its playground runs the real ttyhawk source in your browser. It is available in English, Portuguese, Spanish and Japanese.

## License

[MIT](LICENSE). Made by Alexandre Kohler ([GitHub](https://github.com/kwy404)).
