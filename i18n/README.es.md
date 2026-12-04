<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/banner-dark.svg">
  <img src="../assets/banner-light.svg" alt="ttyhawk: know what the terminal can do, in one tiny call" width="100%">
</picture>

[English](../README.md) | [Português](README.pt.md) | **Español** | [日本語](README.ja.md)

[![npm version](https://img.shields.io/npm/v/ttyhawk?color=f6a823&label=npm)](https://www.npmjs.com/package/ttyhawk)
[![bundle size](https://img.shields.io/bundlejs/size/ttyhawk?color=34e3a4)](https://bundlejs.com/?q=ttyhawk)
[![CI](https://github.com/kwy404/ttyhawk/actions/workflows/ci.yml/badge.svg)](https://github.com/kwy404/ttyhawk/actions/workflows/ci.yml)
[![license](https://img.shields.io/badge/license-MIT-c4501b)](../LICENSE)

**ttyhawk** detecta lo que admite una terminal en Node.js, Bun y Deno: nivel de color (16 colores, 256 colores o truecolor), unicode, enlaces clicables (OSC 8), entorno de CI y tamaño de la terminal, sin ninguna dependencia.

Toda CLI se hace las mismas preguntas antes de imprimir: ¿puedo usar color, y cuánto? ¿Una marca de verificación se verá bien o se convertirá en un signo de interrogación? ¿Puedo imprimir un enlace clicable? ¿Estoy en CI? Hoy eso requiere cuatro paquetes con cuatro reglamentos ligeramente distintos, todos leyendo el `process.env` global y algunos decidiendo una sola vez al importarse. **ttyhawk** responde todo en una sola llamada, sigue al pie de la letra las convenciones `NO_COLOR`, `FORCE_COLOR` y `CLICOLOR`, te permite inyectar `env` y `argv` para que cada regla sea testeable, y funciona en Node, Bun, Deno y el navegador sin dependencias, en unos 2.6 kB con gzip.

Sitio web y playground en vivo: https://kwy404.github.io/ttyhawk/

## Instalación

```sh
npm install ttyhawk
```

```js
import { detect } from 'ttyhawk';        // ESM
const { detect } = require('ttyhawk');   // CommonJS
```

Deno: `import { detect } from 'npm:ttyhawk';`

## Inicio rápido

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

Revisa el stream en el que realmente escribes:

```js
import { colorLevel, supportsHyperlinks, supportsUnicode } from 'ttyhawk';

const level = colorLevel(process.stderr);
const tick = supportsUnicode() ? '\u2714' : 'v';
const link = (text, url) =>
  supportsHyperlinks(process.stderr) ? `\x1b]8;;${url}\x07${text}\x1b]8;;\x07` : `${text} (${url})`;
```

Prueba tu CLI bajo cualquier terminal sin tocar `process.env`:

```js
import { detect } from 'ttyhawk';

detect(null, {
  env: { TERM: 'xterm-256color', NO_COLOR: '1' },
  platform: 'linux',
  isTTY: true,
}).colorLevel; // 0
```

## API

Cada función lee el entorno de ejecución actual por defecto y acepta las mismas
opciones para reemplazar cualquier entrada. Nada se calcula al importar, y nada
se guarda en caché salvo la cadena de versión del sistema operativo.

### Opciones

| Opción | Tipo | Valor por defecto | Significado |
| --- | --- | --- | --- |
| `env` | `Record<string, string \| undefined>` | `process.env`, `Deno.env`, o `{}` en un navegador | Entorno a leer. |
| `argv` | `boolean \| string[]` | `false` | `true` lee flags al estilo `--color` de `process.argv.slice(2)` (o `Deno.args`). Un array se usa como lista de argumentos. Desactivado por defecto para que una biblioteca nunca reaccione a flags destinados al programa anfitrión. |
| `platform` | `string` | `process.platform` (o a partir de `Deno.build.os`) | Nombre de la plataforma; `win32` activa las reglas de Windows. |
| `osRelease` | `string` | `os.release()` cuando se puede leer | Se usa para el número de build de Windows. |
| `isTTY` | `boolean` | `stream.isTTY` | Sobrescribe el indicador TTY del stream. |

### `detect(stream?, options?)`

Devuelve `{ isTTY, colorLevel, unicode, hyperlinks, columns, rows, isCI, ciName }`.
`stream` usa `process.stdout` por defecto; pasa `process.stderr` si es ahí donde escribes, o `null` para evaluar solo el entorno (en ese caso `isTTY` viene de la opción, por defecto `false`).

### `colorLevel(stream?, options?)`

Devuelve `0`, `1`, `2` o `3`: sin color, 16 colores, 256 colores, truecolor.

### `supportsUnicode(options?)`

Devuelve `true` cuando los símbolos unicode (dibujo de cajas, marcas de verificación, spinners braille) se muestran correctamente. No depende del stream, porque redirigir UTF-8 a un archivo lo conserva intacto. Acepta `env` y `platform`.

### `supportsHyperlinks(stream?, options?)`

Devuelve `true` cuando la terminal muestra [hipervínculos OSC 8](https://gist.github.com/egmontkob/eb114294efbcd5adb1944c9f3cb5feda).

### `isCI(options?)` y `ciName(options?)`

`isCI` devuelve `true` dentro de integración continua. `ciName` devuelve el proveedor (`'GitHub Actions'`, `'GitLab CI'`, `'CircleCI'`, `'Travis CI'`, `'Buildkite'`, `'Azure Pipelines'`, `'Jenkins'`, `'TeamCity'`, `'Bitbucket Pipelines'`, `'Vercel'`, `'Netlify'`) o `null`. Aceptan `env`.

### `terminalSize(stream?, options?)`

Devuelve `{ columns, rows }` a partir de `stream.columns` y `stream.rows`, luego `stream.getWindowSize()`, luego las variables `COLUMNS` y `LINES`, y por último 80 por 24.

### `toColorDepth(level)` y `fromColorDepth(depth)`

Convierten entre un nivel y la profundidad en bits que devuelve [`writeStream.getColorDepth()`](https://nodejs.org/api/tty.html#writestreamgetcolordepthenv) de Node: `0` es `1`, `1` es `4`, `2` es `8`, `3` es `24`. Ambas lanzan un `RangeError` con cualquier otro valor, por ejemplo `ttyhawk: color level must be 0, 1, 2 or 3, got 4`.

Fuera de eso, ninguna función lanza errores ante entradas inusuales: un stream ausente, un getter de env que lanza una excepción (Deno sin `--allow-env`) o una versión del sistema operativo ilegible recurren a respuestas seguras.

## Notas de comportamiento y referencias a las especificaciones

### Precedencia del color

Gana la primera regla que aplique.

1. **Flags de línea de comandos**, solo con `argv`. `--no-color`, `--no-colors`, `--color=false`, `--color=never` y `--color=0` desactivan el color. `--color=16`, `--color=256` y `--color=16m` (también `full`, `truecolor`, `24bit`, `1`, `2`, `3`) fijan el nivel. `--color`, `--colors`, `--color=true` y `--color=always` fuerzan el color. `--color=auto` y los valores desconocidos delegan en las reglas siguientes. Gana el último flag antes de `--`.
2. **`FORCE_COLOR`** ([force-color.org](https://force-color.org)). `0` o `false` desactivan el color. `1`, `2`, `3` fijan exactamente ese nivel; los números mayores se limitan a `3`. `true` y cualquier otro valor no vacío fuerzan el color con la profundidad detectada (como mínimo `1`). Un valor vacío se ignora. FORCE_COLOR prevalece sobre NO_COLOR, igual que en Node.
3. **`NO_COLOR`** ([no-color.org](https://no-color.org)) y **`NODE_DISABLE_COLORS`**: cualquier valor no vacío desactiva el color. Los valores vacíos se ignoran.
4. **`CLICOLOR_FORCE`** ([bixense.com/clicolors](https://bixense.com/clicolors/)): cualquier valor no vacío distinto de `0` fuerza el color con la profundidad detectada.
5. **`CLICOLOR=0`** desactiva el color.
6. **Sin TTY**: sin color, a menos que alguna de las reglas anteriores lo haya forzado.
7. **`TERM=dumb`**: sin color (o `1` si se fuerza).
8. **Windows**: `WT_SESSION` (Windows Terminal) es truecolor. Si no, decide el número de build, con los mismos umbrales que Node: el build 14931 o posterior es truecolor, 10586 o posterior es 256 colores, y los anteriores son 16 colores. Si la versión no se puede leer (Node 18 con ESM, Deno sin `--allow-sys`), se asume un Windows actual.
9. **CI**: GitHub Actions y CircleCI son truecolor; GitLab CI, Travis CI y Buildkite son 256 colores; Azure Pipelines es 16 colores (la misma tabla que Node). TeamCity 9.1 y posteriores son 16 colores, y los anteriores no tienen color. Los demás proveedores pasan a las reglas de terminal.
10. **`COLORTERM=truecolor`** o **`24bit`**: truecolor.
11. **`TERM_PROGRAM`**: `iTerm.app` es truecolor desde la versión 3 (256 colores antes), `Apple_Terminal` es 256 colores, y `vscode`, `WezTerm` y `ghostty` son truecolor.
12. **`TERM`**: `xterm-kitty`, `xterm-ghostty`, `wezterm`, `alacritty`, `foot` y los nombres que terminan en `-truecolor`, `-24bit` o `-direct` son truecolor. Los nombres que terminan en `-256color` o `-256` son 256 colores. Los nombres que empiezan con `xterm`, `screen`, `tmux`, `vt100` a `vt299`, `rxvt`, `ansi`, `cygwin`, `linux`, `konsole`, `putty`, `eterm`, o que contienen `color`, son 16 colores.
13. **Cualquier otro valor de `COLORTERM`**, o **`CLICOLOR`** con un valor distinto de `0`: 16 colores.
14. En cualquier otro caso: sin color.

### Unicode

- Fuera de Windows, unicode está activado, excepto en la consola del kernel de Linux (`TERM=linux`) y cuando el locale (`LC_ALL`, luego `LC_CTYPE`, luego `LANG`) indica un charset distinto de UTF-8, como `en_US.ISO-8859-1`. Un locale sin charset (`C`, `POSIX`) no aporta ninguna opinión.
- En Windows, unicode está activado en Windows Terminal (`WT_SESSION`), VS Code, WezTerm, Terminus, Cmder (`ConEmuTask={cmd::Cmder}`), las terminales de JetBrains, las terminales que definen `TERM` como `xterm-256color`, `alacritty` o `rxvt-unicode`, y en CI (los visores de logs son páginas web). La consola clásica queda desactivada.

### Hipervínculos

1. `FORCE_HYPERLINK`: `0` o `false` los desactivan, cualquier otro valor no vacío los activa.
2. Con `argv`: `--no-hyperlink(s)`, `--hyperlink=false|never|0` los desactivan; `--hyperlink(s)`, `--hyperlink=true|always|1` los activan.
3. Sin TTY, o con `TERM=dumb`: desactivados.
4. Windows Terminal: activados. CI: desactivados.
5. `TERM_PROGRAM`: iTerm 3.1 y posteriores, builds de WezTerm desde 20200620, VS Code 1.72 y posteriores, ghostty: activados. Apple Terminal: desactivados.
6. Otras consolas de Windows: desactivados.
7. Terminales VTE (GNOME Terminal, Tilix y otras) desde `VTE_VERSION` 0.50.1: activados. Se ha reportado que 0.50.0 se cuelga.
8. `TERM` de kitty, ghostty, WezTerm, Alacritty o foot: activados. En otro caso, desactivados.

Los hipervínculos no dependen del nivel de color: `NO_COLOR` se refiere al color, y una secuencia OSC 8 no imprime color.

### CI

`CI=false` o `CI=0` desactivan por completo la detección de CI, aunque existan variables de proveedores. En otro caso, los proveedores se comprueban en este orden: `GITHUB_ACTIONS`, `GITLAB_CI`, `CIRCLECI`, `TRAVIS`, `BUILDKITE`, `TF_BUILD` (Azure Pipelines), `JENKINS_URL` junto con `BUILD_ID`, `TEAMCITY_VERSION`, `BITBUCKET_COMMIT`, `VERCEL` o `NOW_BUILDER`, `NETLIFY`. Cualquier `CI` o `CONTINUOUS_INTEGRATION` no vacío cuenta como CI con `ciName` igual a `null`. Ten en cuenta que Vercel y Netlify también definen su variable en las funciones serverless en tiempo de ejecución, no solo durante los builds.

### Relación con getColorDepth de Node

`tty.WriteStream#getColorDepth(env)` de Node responde la pregunta del color para un stream que ya es un TTY. `toColorDepth(colorLevel(stream))` da el mismo número en los casos comunes; `test/depth.test.js` comprueba la coincidencia en 32 entornos con Node 24 y fija estas diferencias:

| Entorno | Node | ttyhawk | Por qué |
| --- | --- | --- | --- |
| `FORCE_COLOR=yes` | 1 bit | 4 bit | force-color.org: cualquier valor no vacío fuerza el color |
| `FORCE_COLOR=4` | 1 bit | 24 bit | los números mayores que 3 se limitan |
| `FORCE_COLOR=` (vacío) | 4 bit | ignorado | los valores vacíos se ignoran, igual que con NO_COLOR |
| `FORCE_COLOR=true` con `COLORTERM=truecolor` | 4 bit | 24 bit | forzar mantiene la profundidad detectada |
| `TERM=screen-256color`, `tmux-256color` | 4 bit | 8 bit | todo TERM `-256color`, no solo xterm |
| `TERM=xterm-direct`, `wezterm`, `alacritty` | 4 o 1 bit | 24 bit | terminales truecolor por nombre de TERM |
| `TERM_PROGRAM=vscode`, `ghostty` | 1 bit | 24 bit | terminales truecolor por programa |
| `CLICOLOR=1` | 1 bit | 4 bit | bixense.com/clicolors |
| `TMUX` definido, sin TERM | 24 bit | 4 bit | tmux define TERM por su cuenta; TMUX por sí solo no dice nada sobre la terminal externa |
| `TF_BUILD` sin `AGENT_NAME` | 1 bit | 4 bit | Azure Pipelines se detecta solo con `TF_BUILD` |

A diferencia de `getColorDepth`, `colorLevel` también comprueba que el stream sea un TTY, lee `CLICOLOR` y la línea de comandos, y funciona sin stream.

## Benchmarks

`npm run bench` (con los demás paquetes instalados en un directorio temporal, consulta CONTRIBUTING.md). Mediana de 5 ejecuciones tras el calentamiento, operaciones por segundo, con todas las bibliotecas leyendo los mismos valores de `process.env` salvo que se indique lo contrario. Node v24.16.0, AMD Ryzen 7 7800X3D, Windows 10 (19045).

| Nivel de color | ops/s |
| --- | ---: |
| ttyhawk `colorLevel` (objeto env) | 1,520,363 |
| ttyhawk `colorLevel` (process.env) | 159,164 |
| node `getColorDepth` (process.env) | 481,718 |
| supports-color 11.0.0 | 376,807 |

| Unicode | ops/s |
| --- | ---: |
| ttyhawk `supportsUnicode` | 171,826 |
| is-unicode-supported 2.1.0 | 219,912 |

| Hipervínculos | ops/s |
| --- | ---: |
| ttyhawk `supportsHyperlinks` | 66,635 |
| supports-hyperlinks 5.0.0 | 109,802 |

| Todo | ops/s |
| --- | ---: |
| ttyhawk `detect` | 47,672 |

Lectura honesta: en Windows cada lectura de `process.env` cuesta unos 0.6 microsegundos, y ttyhawk lee más variables que Node y que los paquetes de propósito único porque sigue más reglas (CLICOLOR, locales, proveedores de CI, Windows Terminal), así que es más lento por llamada con `process.env`. Con un objeto env simple es, por mucho, el más rápido. La detección está pensada para ejecutarse una vez al arrancar, donde una sola llamada cuesta unos pocos microsegundos en cualquier caso; dentro de un bucle intensivo, llámala una vez y guarda el resultado.

## Tamaño

Medido sobre `src/index.js`, el punto de entrada ESM (`npm run size` usa un minificador que solo elimina espacios en blanco; la cifra de terser usa terser 5.51 con mangling, instalado fuera del repositorio):

| | bytes |
| --- | ---: |
| código fuente | 18,028 |
| minificado (terser) | 6,218 |
| minificado + gzip (terser) | **2,664** |
| minificado + brotli (terser) | 2,442 |
| minificado + gzip (`npm run size`) | 3,073 |

Cero dependencias, `sideEffects: false`, cada export es una función con nombre y admite tree shaking.

## Compatibilidad

| Entorno de ejecución | Estado |
| --- | --- |
| Node 18, 20, 22, 24 | Probado en CI en Linux; Node 24 también en Windows y macOS |
| Bun 1.x | Prueba básica (smoke test) en CI |
| Deno 2 | Prueba básica (smoke test) en CI, con y sin `--allow-env` y `--allow-sys` |
| Navegadores | Funciona; informa que no hay TTY ni color a menos que pases opciones |

En Node anterior a 20.16, el build ESM no puede leer `os.release()` sin un import de nivel superior (usa `process.getBuiltinModule`), así que asume un Windows actual a menos que pases `osRelease`. El build CommonJS se comporta igual.

## Por qué no X

Los cuatro paquetes siguientes son excelentes y muy usados; ttyhawk se comparó con las versiones indicadas ejecutando 34 escenarios en cada uno, en un proceso nuevo (`npm run compare`).

- **supports-color 11.0.0** solo responde la pregunta del color. Lee el `process.env` global y lee los flags `--color` de `process.argv` al cargarse, así que las pruebas tienen que modificar variables globales y volver a importar. No lee `NO_COLOR` ni `CLICOLOR`. Los resultados difieren en: `NO_COLOR=1` (informa 256 colores, ttyhawk 0), `CLICOLOR=0` (2 frente a 0), `CLICOLOR_FORCE=1` sin TTY (0 frente a 1), `FORCE_COLOR=yes` sin TTY (0 frente a 1), un `FORCE_COLOR` vacío sin TTY (1 frente a 0), `TERM=xterm-direct` (1 frente a 3), `TERM=alacritty` (0 frente a 3), VS Code y WezTerm sin `COLORTERM` (2 frente a 3), GitLab CI con TTY (1 frente a 2), Azure Pipelines sin TTY (1 frente a 0: colorea la salida de Azure incluso cuando se redirige) y `CI=false` con variables de GitHub (3 frente a 0).
- **is-unicode-supported 2.1.0** devuelve `true` en todos lados fuera de Windows excepto con `TERM=linux`. ttyhawk además respeta un locale explícito que no sea UTF-8 (`LANG=en_US.ISO-8859-1`) y considera que CI en runners de Windows soporta unicode.
- **supports-hyperlinks 5.0.0** depende de supports-color y has-flag y siempre lee los flags de línea de comandos. Devuelve `false` para Alacritty cuando supports-color no detecta color (solo `TERM=alacritty`) y `true` en Netlify. ttyhawk considera que los visores de logs de CI, incluido el de Netlify, no muestran OSC 8.
- **ci-info 4.5.0** conoce muchos más proveedores (55 en su lista de vendors) y detecta pull requests; úsalo si necesitas eso. Evalúa una sola vez al cargarse, llama a Netlify `Netlify CI` y trata más variables (`BUILD_NUMBER`, `RUN_ID` y otras) como señales genéricas de CI. Para los once proveedores que lista ttyhawk, ambos detectan el mismo CI en todos los escenarios probados; solo difiere el nombre de Netlify.

Elige ttyhawk cuando quieras un único reglamento coherente para todas estas preguntas, entradas inyectables para las pruebas y ninguna dependencia.

## Preguntas frecuentes

**¿Por qué `colorLevel` es 0 en mis logs de CI?** Los runners de CI no conectan un TTY a tu proceso. Define `FORCE_COLOR=1` (o `2`, `3`) en el job, como la mayoría de las configuraciones de CI ya hacen para otras herramientas.

**¿De verdad `FORCE_COLOR` gana sobre `NO_COLOR`?** Sí, igual que en Node. `NO_COLOR` es una preferencia general del usuario, mientras que `FORCE_COLOR` suele definirse para un job o un comando concreto, así que gana el ajuste más específico. Los flags de línea de comandos ganan sobre ambos.

**¿Por qué los flags están desactivados por defecto?** Una biblioteca que inspecciona `process.argv` reacciona a flags destinados a otro (`mytool --no-color` se propaga a cada dependencia). Pasa `argv: true` solo en el punto de entrada de tu CLI.

**¿Puedo usarlo en el navegador?** Sí. Sin opciones informa que no hay TTY, no hay color y un tamaño de 80 por 24, que es lo correcto para una página. El playground del sitio web ejecuta la biblioteca real en el navegador con entornos simulados.

**¿Emite códigos ANSI?** No. Solo detecta. Combínalo con cualquier biblioteca de colores, o escribe tú mismo los códigos de escape.

## Sitio web

El sitio web está construido con [Monsoon](https://github.com/kwy404/monsoon), [Voodoo.js](https://github.com/kwy404/Voodoo.js) y [glyphfox](https://github.com/kwy404/glyphfox), y su playground ejecuta el código fuente real de ttyhawk en tu navegador. Está disponible en inglés, portugués, español y japonés.

## Licencia

[MIT](../LICENSE). Hecho por Alexandre Kohler ([GitHub](https://github.com/kwy404)).
