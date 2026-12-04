<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/banner-dark.svg">
  <img src="../assets/banner-light.svg" alt="ttyhawk: saiba o que o terminal consegue fazer, em uma chamada minúscula" width="100%">
</picture>

[English](../README.md) | **Português** | [Español](README.es.md) | [日本語](README.ja.md)

[![npm version](https://img.shields.io/npm/v/ttyhawk?color=f6a823&label=npm)](https://www.npmjs.com/package/ttyhawk)
[![bundle size](https://img.shields.io/bundlejs/size/ttyhawk?color=34e3a4)](https://bundlejs.com/?q=ttyhawk)
[![CI](https://github.com/kwy404/ttyhawk/actions/workflows/ci.yml/badge.svg)](https://github.com/kwy404/ttyhawk/actions/workflows/ci.yml)
[![license](https://img.shields.io/badge/license-MIT-c4501b)](../LICENSE)

**ttyhawk** detecta o que um terminal suporta no Node.js, Bun e Deno: nível de cor (16 cores, 256 cores ou truecolor), unicode, links clicáveis (OSC 8), ambiente de CI e tamanho do terminal, sem nenhuma dependência.

Toda CLI faz as mesmas perguntas antes de imprimir qualquer coisa: posso usar cor, e quanta? Um sinal de check vai aparecer direito ou virar um ponto de interrogação? Dá para imprimir um link clicável? Estou rodando em CI? Hoje isso exige quatro pacotes com quatro conjuntos de regras ligeiramente diferentes, todos lendo o `process.env` global, alguns decidindo uma única vez no momento do import. O **ttyhawk** responde tudo isso em uma chamada, segue as convenções `NO_COLOR`, `FORCE_COLOR` e `CLICOLOR` à risca, permite injetar `env` e `argv` para que cada regra possa ser testada e roda no Node, Bun, Deno e no navegador sem nenhuma dependência, em cerca de 2.6 kB com gzip.

Site e playground ao vivo: https://kwy404.github.io/ttyhawk/

## Instalação

```sh
npm install ttyhawk
```

```js
import { detect } from 'ttyhawk';        // ESM
const { detect } = require('ttyhawk');   // CommonJS
```

Deno: `import { detect } from 'npm:ttyhawk';`

## Primeiros passos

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

Verifique o stream em que você realmente escreve:

```js
import { colorLevel, supportsHyperlinks, supportsUnicode } from 'ttyhawk';

const level = colorLevel(process.stderr);
const tick = supportsUnicode() ? '\u2714' : 'v';
const link = (text, url) =>
  supportsHyperlinks(process.stderr) ? `\x1b]8;;${url}\x07${text}\x1b]8;;\x07` : `${text} (${url})`;
```

Teste sua CLI em qualquer terminal sem mexer no `process.env`:

```js
import { detect } from 'ttyhawk';

detect(null, {
  env: { TERM: 'xterm-256color', NO_COLOR: '1' },
  platform: 'linux',
  isTTY: true,
}).colorLevel; // 0
```

## API

Por padrão, todas as funções leem o runtime atual e aceitam as mesmas opções
para substituir qualquer entrada. Nada é calculado no momento do import, e nada
fica em cache além da string de release do sistema operacional.

### Opções

| Opção | Tipo | Padrão | Significado |
| --- | --- | --- | --- |
| `env` | `Record<string, string \| undefined>` | `process.env`, `Deno.env`, ou `{}` no navegador | Ambiente a ser lido. |
| `argv` | `boolean \| string[]` | `false` | `true` lê flags no estilo `--color` de `process.argv.slice(2)` (ou `Deno.args`). Um array é usado como lista de argumentos. Fica desligado por padrão para que uma biblioteca nunca reaja a flags destinadas ao programa hospedeiro. |
| `platform` | `string` | `process.platform` (ou a partir de `Deno.build.os`) | Nome da plataforma; `win32` ativa as regras do Windows. |
| `osRelease` | `string` | `os.release()` quando for possível ler | Usado para o número de build do Windows. |
| `isTTY` | `boolean` | `stream.isTTY` | Sobrescreve a flag de TTY do stream. |

### `detect(stream?, options?)`

Retorna `{ isTTY, colorLevel, unicode, hyperlinks, columns, rows, isCI, ciName }`.
`stream` tem como padrão `process.stdout`; passe `process.stderr` se é lá que você escreve, ou `null` para avaliar apenas o ambiente (nesse caso `isTTY` vem da opção, com padrão `false`).

### `colorLevel(stream?, options?)`

Retorna `0`, `1`, `2` ou `3`: sem cor, 16 cores, 256 cores, truecolor.

### `supportsUnicode(options?)`

Retorna `true` quando símbolos unicode (desenho de caixas, sinais de check, spinners em braille) são exibidos corretamente. Não depende do stream, porque redirecionar UTF-8 para um arquivo preserva o conteúdo. Aceita `env` e `platform`.

### `supportsHyperlinks(stream?, options?)`

Retorna `true` quando o terminal renderiza [hyperlinks OSC 8](https://gist.github.com/egmontkob/eb114294efbcd5adb1944c9f3cb5feda).

### `isCI(options?)` e `ciName(options?)`

`isCI` retorna `true` dentro de integração contínua. `ciName` retorna o provedor (`'GitHub Actions'`, `'GitLab CI'`, `'CircleCI'`, `'Travis CI'`, `'Buildkite'`, `'Azure Pipelines'`, `'Jenkins'`, `'TeamCity'`, `'Bitbucket Pipelines'`, `'Vercel'`, `'Netlify'`) ou `null`. Ambas aceitam `env`.

### `terminalSize(stream?, options?)`

Retorna `{ columns, rows }` a partir de `stream.columns` e `stream.rows`, depois `stream.getWindowSize()`, depois as variáveis `COLUMNS` e `LINES` e, por fim, 80 por 24.

### `toColorDepth(level)` e `fromColorDepth(depth)`

Convertem entre um nível e a profundidade em bits retornada por [`writeStream.getColorDepth()`](https://nodejs.org/api/tty.html#writestreamgetcolordepthenv) do Node: `0` corresponde a `1`, `1` a `4`, `2` a `8`, `3` a `24`. As duas lançam um `RangeError` para qualquer outro valor, por exemplo `ttyhawk: color level must be 0, 1, 2 or 3, got 4`.

Fora isso, nenhuma função lança erro com entradas estranhas: um stream ausente, um getter de env que lança exceção (Deno sem `--allow-env`) ou uma release do sistema que não pode ser lida, tudo cai em respostas seguras.

## Notas de comportamento e referências às especificações

### Precedência de cor

Vence a primeira regra que se aplica.

1. **Flags de linha de comando**, apenas com `argv`. `--no-color`, `--no-colors`, `--color=false`, `--color=never` e `--color=0` desligam a cor. `--color=16`, `--color=256` e `--color=16m` (também `full`, `truecolor`, `24bit`, `1`, `2`, `3`) definem o nível. `--color`, `--colors`, `--color=true` e `--color=always` forçam a cor. `--color=auto` e valores desconhecidos deixam a decisão para as regras abaixo. Vale a última flag antes de `--`.
2. **`FORCE_COLOR`** ([force-color.org](https://force-color.org)). `0` ou `false` desligam a cor. `1`, `2`, `3` definem exatamente esse nível, e números maiores são limitados a `3`. `true` e qualquer outro valor não vazio forçam a cor na profundidade detectada (no mínimo `1`). Um valor vazio é ignorado. FORCE_COLOR vence NO_COLOR, como no Node.
3. **`NO_COLOR`** ([no-color.org](https://no-color.org)) e **`NODE_DISABLE_COLORS`**: qualquer valor não vazio desliga a cor. Valores vazios são ignorados.
4. **`CLICOLOR_FORCE`** ([bixense.com/clicolors](https://bixense.com/clicolors/)): qualquer valor não vazio diferente de `0` força a cor na profundidade detectada.
5. **`CLICOLOR=0`** desliga a cor.
6. **Sem TTY**: sem cor, a menos que alguma regra acima a tenha forçado.
7. **`TERM=dumb`**: sem cor (ou `1` quando forçada).
8. **Windows**: `WT_SESSION` (Windows Terminal) é truecolor. Caso contrário, o número de build decide, com os mesmos limites do Node: build 14931 ou posterior é truecolor, 10586 ou posterior é 256 cores, versões anteriores são 16 cores. Se a release não puder ser lida (Node 18 com ESM, Deno sem `--allow-sys`), assume-se um Windows atual.
9. **CI**: GitHub Actions e CircleCI são truecolor; GitLab CI, Travis CI e Buildkite são 256 cores; Azure Pipelines é 16 cores (a mesma tabela do Node). TeamCity 9.1 ou posterior é 16 cores, versões anteriores ficam sem cor. Outros provedores seguem para as regras de terminal.
10. **`COLORTERM=truecolor`** ou **`24bit`**: truecolor.
11. **`TERM_PROGRAM`**: `iTerm.app` é truecolor a partir da versão 3 (256 cores antes disso), `Apple_Terminal` é 256 cores, `vscode`, `WezTerm` e `ghostty` são truecolor.
12. **`TERM`**: `xterm-kitty`, `xterm-ghostty`, `wezterm`, `alacritty`, `foot` e nomes terminados em `-truecolor`, `-24bit` ou `-direct` são truecolor. Nomes terminados em `-256color` ou `-256` são 256 cores. Nomes que começam com `xterm`, `screen`, `tmux`, `vt100` a `vt299`, `rxvt`, `ansi`, `cygwin`, `linux`, `konsole`, `putty`, `eterm`, ou que contêm `color`, são 16 cores.
13. **Qualquer outro valor de `COLORTERM`**, ou **`CLICOLOR`** com valor diferente de `0`: 16 cores.
14. Caso contrário: sem cor.

### Unicode

- Fora do Windows, unicode fica ligado, exceto no console do kernel Linux (`TERM=linux`) e quando o locale (`LC_ALL`, depois `LC_CTYPE`, depois `LANG`) indica um charset diferente de UTF-8, como `en_US.ISO-8859-1`. Um locale sem charset (`C`, `POSIX`) não influencia a decisão.
- No Windows, unicode fica ligado no Windows Terminal (`WT_SESSION`), VS Code, WezTerm, Terminus, Cmder (`ConEmuTask={cmd::Cmder}`), terminais da JetBrains, terminais que definem `TERM` como `xterm-256color`, `alacritty` ou `rxvt-unicode`, e em CI (os visualizadores de log são páginas web). O console clássico fica desligado.

### Hyperlinks

1. `FORCE_HYPERLINK`: `0` ou `false` desligam, qualquer outro valor não vazio liga.
2. Com `argv`: `--no-hyperlink(s)`, `--hyperlink=false|never|0` desligam; `--hyperlink(s)`, `--hyperlink=true|always|1` ligam.
3. Sem TTY, ou `TERM=dumb`: desligado.
4. Windows Terminal: ligado. CI: desligado.
5. `TERM_PROGRAM`: iTerm 3.1 ou posterior, builds do WezTerm a partir de 20200620, VS Code 1.72 ou posterior, ghostty: ligado. Apple Terminal: desligado.
6. Outros consoles do Windows: desligado.
7. Terminais VTE (GNOME Terminal, Tilix e outros) a partir de `VTE_VERSION` 0.50.1: ligado. Há relatos de que a 0.50.0 trava.
8. `TERM` de kitty, ghostty, WezTerm, Alacritty ou foot: ligado. Caso contrário, desligado.

Hyperlinks não dependem do nível de cor: `NO_COLOR` trata de cor, e uma sequência OSC 8 não imprime cor nenhuma.

### CI

`CI=false` ou `CI=0` desliga totalmente a detecção de CI, mesmo quando variáveis de provedores estão definidas. Caso contrário, os provedores são verificados nesta ordem: `GITHUB_ACTIONS`, `GITLAB_CI`, `CIRCLECI`, `TRAVIS`, `BUILDKITE`, `TF_BUILD` (Azure Pipelines), `JENKINS_URL` junto com `BUILD_ID`, `TEAMCITY_VERSION`, `BITBUCKET_COMMIT`, `VERCEL` ou `NOW_BUILDER`, `NETLIFY`. Qualquer `CI` ou `CONTINUOUS_INTEGRATION` não vazio conta como CI, com `ciName` igual a `null`. Note que Vercel e Netlify também definem suas variáveis em funções serverless durante a execução, não apenas nos builds.

### Relação com o getColorDepth do Node

O `tty.WriteStream#getColorDepth(env)` do Node responde à pergunta sobre cor para um stream que já é um TTY. `toColorDepth(colorLevel(stream))` dá o mesmo número nos casos comuns; `test/depth.test.js` verifica a concordância em 32 ambientes no Node 24 e fixa estas diferenças:

| Ambiente | Node | ttyhawk | Motivo |
| --- | --- | --- | --- |
| `FORCE_COLOR=yes` | 1 bit | 4 bit | force-color.org: qualquer valor não vazio força a cor |
| `FORCE_COLOR=4` | 1 bit | 24 bit | números acima de 3 são limitados |
| `FORCE_COLOR=` (vazio) | 4 bit | ignorado | valores vazios são ignorados, como no NO_COLOR |
| `FORCE_COLOR=true` com `COLORTERM=truecolor` | 4 bit | 24 bit | forçar mantém a profundidade detectada |
| `TERM=screen-256color`, `tmux-256color` | 4 bit | 8 bit | todo TERM `-256color`, não só xterm |
| `TERM=xterm-direct`, `wezterm`, `alacritty` | 4 ou 1 bit | 24 bit | terminais truecolor pelo nome do TERM |
| `TERM_PROGRAM=vscode`, `ghostty` | 1 bit | 24 bit | terminais truecolor pelo programa |
| `CLICOLOR=1` | 1 bit | 4 bit | bixense.com/clicolors |
| `TMUX` definido, sem TERM | 24 bit | 4 bit | o tmux define o TERM por conta própria; TMUX sozinho não diz nada sobre o terminal externo |
| `TF_BUILD` sem `AGENT_NAME` | 1 bit | 4 bit | Azure Pipelines detectado apenas por `TF_BUILD` |

Diferente do `getColorDepth`, o `colorLevel` também verifica se o stream é um TTY, lê `CLICOLOR` e a linha de comando, e funciona sem stream.

## Benchmarks

`npm run bench` (com os outros pacotes instalados em um diretório temporário, veja o CONTRIBUTING.md). Mediana de 5 execuções após o aquecimento, em operações por segundo, com todas as bibliotecas lendo os mesmos valores de `process.env`, salvo indicação em contrário. Node v24.16.0, AMD Ryzen 7 7800X3D, Windows 10 (19045).

| Nível de cor | ops/s |
| --- | ---: |
| ttyhawk `colorLevel` (objeto env) | 1,520,363 |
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

| Tudo | ops/s |
| --- | ---: |
| ttyhawk `detect` | 47,672 |

Leitura honesta: no Windows, cada leitura de `process.env` custa cerca de 0.6 microssegundo, e o ttyhawk lê mais variáveis que o Node e os pacotes de propósito único porque segue mais regras (CLICOLOR, locales, provedores de CI, Windows Terminal), então ele é mais lento por chamada com `process.env`. Com um objeto env simples, ele é de longe o mais rápido. A detecção foi pensada para rodar uma vez na inicialização, onde uma única chamada custa poucos microssegundos de qualquer forma; em um loop crítico, chame uma vez e guarde o resultado.

## Tamanho

Medido em `src/index.js`, a entrada ESM (`npm run size` usa um minificador que remove apenas espaços em branco; o valor do terser usa terser 5.51 com mangling, instalado fora do repositório):

| | bytes |
| --- | ---: |
| código-fonte | 18,028 |
| minificado (terser) | 6,218 |
| minificado + gzip (terser) | **2,664** |
| minificado + brotli (terser) | 2,442 |
| minificado + gzip (`npm run size`) | 3,073 |

Zero dependências, `sideEffects: false`, todo export é uma função nomeada e suporta tree shaking.

## Compatibilidade

| Runtime | Status |
| --- | --- |
| Node 18, 20, 22, 24 | Testado em CI no Linux; Node 24 também no Windows e no macOS |
| Bun 1.x | Smoke tests em CI |
| Deno 2 | Smoke tests em CI, com e sem `--allow-env` e `--allow-sys` |
| Navegadores | Funciona, informa que não há TTY nem cor, a menos que você passe opções |

No Node anterior ao 20.16, o build ESM não consegue ler `os.release()` sem um import no nível superior (ele usa `process.getBuiltinModule`), então assume um Windows atual, a menos que você passe `osRelease`. O build CommonJS tem o mesmo comportamento.

## Por que não X

Os quatro pacotes abaixo são excelentes e muito usados; o ttyhawk foi comparado com as versões indicadas rodando 34 cenários em cada um, sempre em um processo novo (`npm run compare`).

- **supports-color 11.0.0** responde apenas à pergunta sobre cor. Ele lê o `process.env` global e lê flags `--color` de `process.argv` ao ser carregado, então os testes precisam alterar variáveis globais e importar de novo. Ele não lê `NO_COLOR` nem `CLICOLOR`. Os resultados diferem para: `NO_COLOR=1` (ele informa 256 cores, o ttyhawk 0), `CLICOLOR=0` (2 contra 0), `CLICOLOR_FORCE=1` sem TTY (0 contra 1), `FORCE_COLOR=yes` sem TTY (0 contra 1), `FORCE_COLOR` vazio sem TTY (1 contra 0), `TERM=xterm-direct` (1 contra 3), `TERM=alacritty` (0 contra 3), VS Code e WezTerm sem `COLORTERM` (2 contra 3), GitLab CI em um TTY (1 contra 2), Azure Pipelines sem TTY (1 contra 0, ele colore a saída do Azure mesmo quando redirecionada) e `CI=false` com variáveis do GitHub (3 contra 0).
- **is-unicode-supported 2.1.0** retorna `true` em qualquer lugar fora do Windows, exceto com `TERM=linux`. O ttyhawk também respeita um locale explicitamente não UTF-8 (`LANG=en_US.ISO-8859-1`) e trata CI em runners Windows como compatível com unicode.
- **supports-hyperlinks 5.0.0** depende de supports-color e has-flag e sempre lê flags de linha de comando. Ele retorna `false` para o Alacritty quando o supports-color não detecta cor (`TERM=alacritty` sozinho) e `true` no Netlify. O ttyhawk considera que os visualizadores de log de CI, incluindo o do Netlify, não renderizam OSC 8.
- **ci-info 4.5.0** conhece muito mais provedores (55 na sua lista de vendors) e detecta PRs; use-o se você precisa disso. Ele avalia tudo uma única vez no carregamento, chama o Netlify de `Netlify CI` e trata mais variáveis (`BUILD_NUMBER`, `RUN_ID` e outras) como sinais genéricos de CI. Para os onze provedores que o ttyhawk lista, os dois detectam o mesmo CI em todos os cenários testados; só o nome do Netlify difere.

Escolha o ttyhawk quando quiser um único conjunto de regras consistente para todas essas perguntas, entradas injetáveis para testes e nenhuma dependência.

## Perguntas frequentes

**Por que `colorLevel` é 0 nos meus logs de CI?** Os runners de CI não conectam um TTY ao seu processo. Defina `FORCE_COLOR=1` (ou `2`, `3`) no job, como a maioria das configurações de CI já faz para outras ferramentas.

**`FORCE_COLOR` realmente vence `NO_COLOR`?** Sim, como no Node. `NO_COLOR` é uma preferência geral do usuário, enquanto `FORCE_COLOR` normalmente é definido para um job ou um comando específico, então a configuração mais específica vence. Flags de linha de comando vencem as duas.

**Por que as flags vêm desligadas por padrão?** Uma biblioteca que fica olhando o `process.argv` reage a flags destinadas a outro programa (`mytool --no-color` acaba chegando a todas as dependências). Passe `argv: true` apenas no ponto de entrada da sua CLI.

**Posso usar no navegador?** Sim. Sem opções, ele informa que não há TTY nem cor e um tamanho de 80 por 24, o que é o correto para uma página. O playground do site roda a biblioteca real no navegador com ambientes simulados.

**Ele emite códigos ANSI?** Não. Ele apenas detecta. Combine com qualquer biblioteca de cores, ou escreva os códigos de escape você mesmo.

## Site

O site foi construído com [Monsoon](https://github.com/kwy404/monsoon), [Voodoo.js](https://github.com/kwy404/Voodoo.js) e [glyphfox](https://github.com/kwy404/glyphfox), e o playground roda o código-fonte real do ttyhawk no seu navegador. Ele está disponível em inglês, português, espanhol e japonês.

## Licença

[MIT](../LICENSE). Feito por Alexandre Kohler ([GitHub](https://github.com/kwy404)).
