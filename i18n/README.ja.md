<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/banner-dark.svg">
  <img src="../assets/banner-light.svg" alt="ttyhawk: know what the terminal can do, in one tiny call" width="100%">
</picture>

[English](../README.md) | [Português](README.pt.md) | [Español](README.es.md) | **日本語**

[![npm version](https://img.shields.io/npm/v/ttyhawk?color=f6a823&label=npm)](https://www.npmjs.com/package/ttyhawk)
[![bundle size](https://img.shields.io/bundlejs/size/ttyhawk?color=34e3a4)](https://bundlejs.com/?q=ttyhawk)
[![CI](https://github.com/kwy404/ttyhawk/actions/workflows/ci.yml/badge.svg)](https://github.com/kwy404/ttyhawk/actions/workflows/ci.yml)
[![license](https://img.shields.io/badge/license-MIT-c4501b)](../LICENSE)

**ttyhawk** は Node.js、Bun、Deno で、ターミナルが何に対応しているかを判定します。色レベル (16 色、256 色、トゥルーカラー)、Unicode、クリックできるハイパーリンク (OSC 8)、CI 環境、ターミナルのサイズを、依存パッケージなしで調べられます。

どの CLI も、出力する前に同じことを確認します。色は使えるか、使えるなら何色までか。チェックマークは正しく表示されるのか、それとも疑問符に化けるのか。クリック可能なリンクを出力できるか。CI の中で動いているのか。現状これらを調べるには 4 つのパッケージが必要で、それぞれ微妙に異なるルールを持ち、どれもグローバルな `process.env` を読み、中には import 時に一度だけ判定してしまうものもあります。**ttyhawk** はこれらすべてに 1 回の呼び出しで答えます。`NO_COLOR`、`FORCE_COLOR`、`CLICOLOR` の規約に厳密に従い、`env` と `argv` を注入できるのですべてのルールをテスト可能にし、Node、Bun、Deno、ブラウザで依存関係ゼロ、gzip 後わずか約 2.6 kB で動作します。

Web サイトとライブプレイグラウンド: https://kwy404.github.io/ttyhawk/

## インストール

```sh
npm install ttyhawk
```

```js
import { detect } from 'ttyhawk';        // ESM
const { detect } = require('ttyhawk');   // CommonJS
```

Deno: `import { detect } from 'npm:ttyhawk';`

## クイックスタート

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

実際に書き込むストリームを指定して確認できます。

```js
import { colorLevel, supportsHyperlinks, supportsUnicode } from 'ttyhawk';

const level = colorLevel(process.stderr);
const tick = supportsUnicode() ? '\u2714' : 'v';
const link = (text, url) =>
  supportsHyperlinks(process.stderr) ? `\x1b]8;;${url}\x07${text}\x1b]8;;\x07` : `${text} (${url})`;
```

`process.env` に触れることなく、任意のターミナル環境で CLI をテストできます。

```js
import { detect } from 'ttyhawk';

detect(null, {
  env: { TERM: 'xterm-256color', NO_COLOR: '1' },
  platform: 'linux',
  isTTY: true,
}).colorLevel; // 0
```

## API

すべての関数はデフォルトで現在のランタイムから情報を読み取り、共通のオプションでどの入力も差し替えられます。import 時に計算されるものは何もなく、OS のリリース文字列以外はキャッシュされません。

### オプション

| オプション | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `env` | `Record<string, string \| undefined>` | `process.env`、`Deno.env`、ブラウザでは `{}` | 読み取る環境変数。 |
| `argv` | `boolean \| string[]` | `false` | `true` にすると `process.argv.slice(2)`(または `Deno.args`)から `--color` 形式のフラグを読み取ります。配列を渡すと、それを引数リストとして使います。ホストプログラム向けのフラグにライブラリが反応してしまわないよう、デフォルトでは無効です。 |
| `platform` | `string` | `process.platform`(または `Deno.build.os` から取得) | プラットフォーム名。`win32` で Windows 用のルールが有効になります。 |
| `osRelease` | `string` | 読み取れる場合は `os.release()` | Windows のビルド番号の判定に使います。 |
| `isTTY` | `boolean` | `stream.isTTY` | ストリームの TTY フラグを上書きします。 |

### `detect(stream?, options?)`

`{ isTTY, colorLevel, unicode, hyperlinks, columns, rows, isCI, ciName }` を返します。
`stream` のデフォルトは `process.stdout` です。`process.stderr` に書き込む場合はそれを渡してください。`null` を渡すと環境だけで判定します(この場合 `isTTY` はオプションの値を使い、デフォルトは `false`)。

### `colorLevel(stream?, options?)`

`0`、`1`、`2`、`3` のいずれかを返します。それぞれ色なし、16 色、256 色、トゥルーカラーを表します。

### `supportsUnicode(options?)`

Unicode 記号(罫線、チェックマーク、点字スピナー)が正しく表示される場合に `true` を返します。UTF-8 をファイルにパイプしても内容はそのまま保たれるため、ストリームには依存しません。`env` と `platform` を受け付けます。

### `supportsHyperlinks(stream?, options?)`

ターミナルが [OSC 8 ハイパーリンク](https://gist.github.com/egmontkob/eb114294efbcd5adb1944c9f3cb5feda) を表示できる場合に `true` を返します。

### `isCI(options?)` と `ciName(options?)`

`isCI` は継続的インテグレーション環境の中であれば `true` を返します。`ciName` はプロバイダー名(`'GitHub Actions'`、`'GitLab CI'`、`'CircleCI'`、`'Travis CI'`、`'Buildkite'`、`'Azure Pipelines'`、`'Jenkins'`、`'TeamCity'`、`'Bitbucket Pipelines'`、`'Vercel'`、`'Netlify'`)または `null` を返します。どちらも `env` を受け付けます。

### `terminalSize(stream?, options?)`

`{ columns, rows }` を返します。値は `stream.columns` と `stream.rows`、次に `stream.getWindowSize()`、次に環境変数 `COLUMNS` と `LINES` の順に探し、どれもなければ 80 x 24 になります。

### `toColorDepth(level)` と `fromColorDepth(depth)`

レベルと、Node の [`writeStream.getColorDepth()`](https://nodejs.org/api/tty.html#writestreamgetcolordepthenv) が返すビット深度とを相互に変換します。`0` は `1`、`1` は `4`、`2` は `8`、`3` は `24` に対応します。それ以外の値を渡すと、どちらも `RangeError` を投げます(例: `ttyhawk: color level must be 0, 1, 2 or 3, got 4`)。

これ以外では、想定外の入力で例外を投げる関数はありません。ストリームがない場合、env のゲッターが例外を投げる場合(`--allow-env` なしの Deno)、OS のリリースを読み取れない場合も、すべて安全な値にフォールバックします。

## 動作の詳細と仕様の参照

### 色の優先順位

最初に該当したルールが採用されます。

1. **コマンドラインフラグ**(`argv` 指定時のみ)。`--no-color`、`--no-colors`、`--color=false`、`--color=never`、`--color=0` は色を無効にします。`--color=16`、`--color=256`、`--color=16m`(および `full`、`truecolor`、`24bit`、`1`、`2`、`3`)はレベルを指定します。`--color`、`--colors`、`--color=true`、`--color=always` は色を強制的に有効にします。`--color=auto` と未知の値は以降のルールに判定を委ねます。`--` より前にある最後のフラグが優先されます。
2. **`FORCE_COLOR`**([force-color.org](https://force-color.org))。`0` または `false` で色を無効にします。`1`、`2`、`3` はそのレベルをそのまま設定し、それより大きい数値は `3` に丸められます。`true` やその他の空でない値は、検出された深度(最低 `1`)で色を強制的に有効にします。空の値は無視されます。Node と同様に、FORCE_COLOR は NO_COLOR より優先されます。
3. **`NO_COLOR`**([no-color.org](https://no-color.org))と **`NODE_DISABLE_COLORS`**: 空でない値であれば何でも色を無効にします。空の値は無視されます。
4. **`CLICOLOR_FORCE`**([bixense.com/clicolors](https://bixense.com/clicolors/)): `0` 以外の空でない値であれば、検出された深度で色を強制的に有効にします。
5. **`CLICOLOR=0`** は色を無効にします。
6. **TTY でない場合**: 上記のルールで強制されていない限り、色なしです。
7. **`TERM=dumb`**: 色なし(強制されている場合は `1`)。
8. **Windows**: `WT_SESSION`(Windows Terminal)はトゥルーカラーです。それ以外はビルド番号で判定し、しきい値は Node と同じです。ビルド 14931 以降はトゥルーカラー、10586 以降は 256 色、それより古い場合は 16 色です。リリースを読み取れない場合(ESM の Node 18、`--allow-sys` なしの Deno)は、最新の Windows とみなします。
9. **CI**: GitHub Actions と CircleCI はトゥルーカラー、GitLab CI、Travis CI、Buildkite は 256 色、Azure Pipelines は 16 色です(Node と同じ対応表)。TeamCity は 9.1 以降が 16 色、それより古い場合は色なしです。その他のプロバイダーはターミナルのルールで判定されます。
10. **`COLORTERM=truecolor`** または **`24bit`**: トゥルーカラー。
11. **`TERM_PROGRAM`**: `iTerm.app` はバージョン 3 以降でトゥルーカラー(それより前は 256 色)、`Apple_Terminal` は 256 色、`vscode`、`WezTerm`、`ghostty` はトゥルーカラーです。
12. **`TERM`**: `xterm-kitty`、`xterm-ghostty`、`wezterm`、`alacritty`、`foot`、および `-truecolor`、`-24bit`、`-direct` で終わる名前はトゥルーカラーです。`-256color` または `-256` で終わる名前は 256 色です。`xterm`、`screen`、`tmux`、`vt100` から `vt299`、`rxvt`、`ansi`、`cygwin`、`linux`、`konsole`、`putty`、`eterm` で始まる名前、または `color` を含む名前は 16 色です。
13. **その他の `COLORTERM` の値**、または `0` 以外に設定された **`CLICOLOR`**: 16 色。
14. 上記のいずれにも該当しない場合: 色なし。

### Unicode

- Windows 以外では Unicode は有効です。ただし Linux カーネルコンソール(`TERM=linux`)と、ロケール(`LC_ALL`、`LC_CTYPE`、`LANG` の順)が `en_US.ISO-8859-1` のように UTF-8 以外の文字セットを指定している場合は除きます。文字セットを含まないロケール(`C`、`POSIX`)は判定に影響しません。
- Windows では、Windows Terminal(`WT_SESSION`)、VS Code、WezTerm、Terminus、Cmder(`ConEmuTask={cmd::Cmder}`)、JetBrains のターミナル、`TERM` を `xterm-256color`、`alacritty`、`rxvt-unicode` に設定するターミナル、そして CI(ログビューアは Web ページのため)で Unicode が有効になります。従来のコンソールでは無効です。

### ハイパーリンク

1. `FORCE_HYPERLINK`: `0` または `false` で無効、それ以外の空でない値で有効。
2. `argv` 指定時: `--no-hyperlink(s)`、`--hyperlink=false|never|0` で無効、`--hyperlink(s)`、`--hyperlink=true|always|1` で有効。
3. TTY でない場合、または `TERM=dumb`: 無効。
4. Windows Terminal: 有効。CI: 無効。
5. `TERM_PROGRAM`: iTerm 3.1 以降、20200620 以降の WezTerm ビルド、VS Code 1.72 以降、ghostty は有効。Apple Terminal は無効。
6. その他の Windows コンソール: 無効。
7. VTE ベースのターミナル(GNOME Terminal、Tilix など)は `VTE_VERSION` 0.50.1 以降で有効。0.50.0 はクラッシュすると報告されています。
8. `TERM` が kitty、ghostty、WezTerm、Alacritty、foot の場合: 有効。それ以外は無効。

ハイパーリンクは色レベルに依存しません。`NO_COLOR` は色に関する設定であり、OSC 8 シーケンスは色を出力しないためです。

### CI

`CI=false` または `CI=0` を設定すると、プロバイダーの変数が設定されていても CI 検出を完全に無効にします。それ以外の場合、プロバイダーは次の順で確認されます: `GITHUB_ACTIONS`、`GITLAB_CI`、`CIRCLECI`、`TRAVIS`、`BUILDKITE`、`TF_BUILD`(Azure Pipelines)、`JENKINS_URL` と `BUILD_ID` の組み合わせ、`TEAMCITY_VERSION`、`BITBUCKET_COMMIT`、`VERCEL` または `NOW_BUILDER`、`NETLIFY`。空でない `CI` または `CONTINUOUS_INTEGRATION` があれば、`ciName` が `null` の CI とみなします。なお、Vercel と Netlify はビルド時だけでなく、実行時のサーバーレス関数でもこれらの変数を設定する点に注意してください。

### Node の getColorDepth との関係

Node の `tty.WriteStream#getColorDepth(env)` は、すでに TTY であるストリームについて色の問いに答えます。一般的なケースでは `toColorDepth(colorLevel(stream))` は同じ値になります。`test/depth.test.js` では Node 24 上で 32 の環境について一致を確認しており、以下の差異を固定しています。

| 環境 | Node | ttyhawk | 理由 |
| --- | --- | --- | --- |
| `FORCE_COLOR=yes` | 1 bit | 4 bit | force-color.org: 空でない値は何でも色を強制する |
| `FORCE_COLOR=4` | 1 bit | 24 bit | 3 を超える数値は丸められる |
| `FORCE_COLOR=`(空) | 4 bit | 無視 | NO_COLOR と同様に空の値は無視される |
| `COLORTERM=truecolor` と併用した `FORCE_COLOR=true` | 4 bit | 24 bit | 強制時も検出された深度を維持する |
| `TERM=screen-256color`, `tmux-256color` | 4 bit | 8 bit | xterm に限らず、すべての `-256color` の TERM |
| `TERM=xterm-direct`, `wezterm`, `alacritty` | 4 または 1 bit | 24 bit | TERM 名によるトゥルーカラーターミナル |
| `TERM_PROGRAM=vscode`, `ghostty` | 1 bit | 24 bit | プログラム名によるトゥルーカラーターミナル |
| `CLICOLOR=1` | 1 bit | 4 bit | bixense.com/clicolors |
| `TMUX` あり、TERM なし | 24 bit | 4 bit | tmux は自身で TERM を設定する。TMUX だけでは外側のターミナルについて何もわからない |
| `AGENT_NAME` なしの `TF_BUILD` | 1 bit | 4 bit | Azure Pipelines を `TF_BUILD` だけで検出する |

`getColorDepth` と異なり、`colorLevel` はストリームが TTY かどうかも確認し、`CLICOLOR` とコマンドラインを読み取り、ストリームがなくても動作します。

## ベンチマーク

`npm run bench`(比較対象のパッケージを作業用ディレクトリにインストールして実行します。CONTRIBUTING.md を参照)。ウォームアップ後の 5 回の実行の中央値で、単位は 1 秒あたりの操作数です。特に注記がない限り、どのライブラリも `process.env` から同じ値を読み取ります。Node v24.16.0、AMD Ryzen 7 7800X3D、Windows 10 (19045)。

| 色レベル | ops/s |
| --- | ---: |
| ttyhawk `colorLevel` (env オブジェクト) | 1,520,363 |
| ttyhawk `colorLevel` (process.env) | 159,164 |
| node `getColorDepth` (process.env) | 481,718 |
| supports-color 11.0.0 | 376,807 |

| Unicode | ops/s |
| --- | ---: |
| ttyhawk `supportsUnicode` | 171,826 |
| is-unicode-supported 2.1.0 | 219,912 |

| ハイパーリンク | ops/s |
| --- | ---: |
| ttyhawk `supportsHyperlinks` | 66,635 |
| supports-hyperlinks 5.0.0 | 109,802 |

| すべて | ops/s |
| --- | ---: |
| ttyhawk `detect` | 47,672 |

率直に言うと、Windows では `process.env` の読み取り 1 回に約 0.6 マイクロ秒かかります。ttyhawk はより多くのルール(CLICOLOR、ロケール、CI プロバイダー、Windows Terminal)に従うため、Node や単機能のパッケージより多くの変数を読み取り、`process.env` を使う場合は 1 回あたりの呼び出しが遅くなります。プレーンな env オブジェクトを使えば、圧倒的に最速です。検出は起動時に 1 回だけ実行することを想定しており、その場合はどちらでも 1 回数マイクロ秒程度です。ホットループの中では、1 回だけ呼び出して結果を保持してください。

## サイズ

ESM のエントリである `src/index.js` で計測しています(`npm run size` は空白のみを除去するミニファイアを使います。terser の値は、リポジトリ外にインストールした terser 5.51 でマングリングを有効にして計測したものです)。

| | バイト |
| --- | ---: |
| ソース | 18,028 |
| ミニファイ (terser) | 6,218 |
| ミニファイ + gzip (terser) | **2,664** |
| ミニファイ + brotli (terser) | 2,442 |
| ミニファイ + gzip (`npm run size`) | 3,073 |

依存関係ゼロ、`sideEffects: false`、すべてのエクスポートは名前付き関数で、ツリーシェイキングが効きます。

## 互換性

| ランタイム | 状態 |
| --- | --- |
| Node 18, 20, 22, 24 | Linux の CI でテスト済み。Node 24 は Windows と macOS でもテスト |
| Bun 1.x | CI でスモークテスト済み |
| Deno 2 | CI でスモークテスト済み(`--allow-env` と `--allow-sys` の有無の両方) |
| ブラウザ | 動作します。オプションを渡さない限り、TTY なし、色なしと報告します |

Node 20.16 より前では、ESM ビルドはトップレベルの import なしに `os.release()` を読み取れない(`process.getBuiltinModule` を使用しているため)ので、`osRelease` を渡さない限り最新の Windows とみなします。CommonJS ビルドも同じ動作です。

## 他のパッケージではだめなのか

以下の 4 つのパッケージはいずれも優れていて広く使われています。ttyhawk は、34 のシナリオをそれぞれ新しいプロセスで実行し、記載のバージョンと比較しました(`npm run compare`)。

- **supports-color 11.0.0** は色の問いにしか答えません。グローバルな `process.env` を読み、読み込み時に `process.argv` から `--color` フラグを読み取るため、テストではグローバルを書き換えて再 import する必要があります。`NO_COLOR` や `CLICOLOR` は読みません。結果が異なるのは次のケースです: `NO_COLOR=1`(256 色と報告、ttyhawk は 0)、`CLICOLOR=0`(2 対 0)、TTY なしの `CLICOLOR_FORCE=1`(0 対 1)、TTY なしの `FORCE_COLOR=yes`(0 対 1)、TTY なしの空の `FORCE_COLOR`(1 対 0)、`TERM=xterm-direct`(1 対 3)、`TERM=alacritty`(0 対 3)、`COLORTERM` なしの VS Code と WezTerm(2 対 3)、TTY ありの GitLab CI(1 対 2)、TTY なしの Azure Pipelines(1 対 0、パイプ時でも Azure の出力に色を付ける)、GitHub の変数がある状態での `CI=false`(3 対 0)。
- **is-unicode-supported 2.1.0** は Windows 以外では `TERM=linux` を除いて常に `true` を返します。ttyhawk は UTF-8 以外を明示したロケール(`LANG=en_US.ISO-8859-1`)も考慮し、Windows ランナー上の CI を Unicode 対応として扱います。
- **supports-hyperlinks 5.0.0** は supports-color と has-flag に依存し、常にコマンドラインフラグを読み取ります。supports-color が色なしと判定した場合(`TERM=alacritty` のみ)は Alacritty に対して `false` を返し、Netlify では `true` を返します。ttyhawk は Netlify を含め、CI のログビューアは OSC 8 を表示しないものとして扱います。
- **ci-info 4.5.0** はより多くのプロバイダー(ベンダーリストに 55 件)と PR 検出に対応しています。それらが必要ならこちらを使ってください。読み込み時に一度だけ評価し、Netlify を `Netlify CI` と命名し、より多くの変数(`BUILD_NUMBER`、`RUN_ID` など)を汎用的な CI のシグナルとして扱います。ttyhawk が対応する 11 のプロバイダーについては、テストしたすべてのシナリオで両者は同じ CI を検出し、異なるのは Netlify の名前だけでした。

これらすべての問いに対して一貫したルールを使いたい、テスト用に入力を注入したい、依存関係を持ちたくない、という場合は ttyhawk を選んでください。

## FAQ

**CI のログで `colorLevel` が 0 になるのはなぜですか?** CI ランナーはプロセスに TTY を割り当てないためです。多くの CI 設定で他のツール向けにすでに行われているように、ジョブで `FORCE_COLOR=1`(または `2`、`3`)を設定してください。

**`FORCE_COLOR` は本当に `NO_COLOR` より優先されるのですか?** はい、Node と同じです。`NO_COLOR` はユーザー全体の設定で、`FORCE_COLOR` は通常 1 つのジョブや 1 つのコマンドに対して設定されるため、より限定的な設定が優先されます。コマンドラインフラグはその両方より優先されます。

**フラグがデフォルトで無効なのはなぜですか?** `process.argv` を読み取るライブラリは、他者向けのフラグにも反応してしまいます(`mytool --no-color` はすべての依存パッケージに伝わります)。`argv: true` は CLI のエントリポイントでのみ渡してください。

**ブラウザで使えますか?** はい。オプションなしでは TTY なし、色なし、サイズ 80 x 24 と報告し、これは Web ページとして正しい値です。Web サイトのプレイグラウンドでは、シミュレートした環境で実際のライブラリをブラウザ上で実行しています。

**ANSI コードを出力しますか?** いいえ。検出のみを行います。任意のカラーライブラリと組み合わせるか、エスケープコードを自分で書いてください。

## Web サイト

Web サイトは [Monsoon](https://github.com/kwy404/monsoon)、[Voodoo.js](https://github.com/kwy404/Voodoo.js)、[glyphfox](https://github.com/kwy404/glyphfox) で構築されており、プレイグラウンドでは実際の ttyhawk のソースがブラウザ上で動作します。英語、ポルトガル語、スペイン語、日本語で利用できます。

## ライセンス

[MIT](../LICENSE)。作者: Alexandre Kohler([GitHub](https://github.com/kwy404))。
