# Contributing to ttyhawk

Thanks for helping. Issues and pull requests are welcome.

## Setup

```sh
git clone https://github.com/kwy404/ttyhawk.git
cd ttyhawk
npm test          # builds dist/index.cjs, then runs node:test
npm run coverage  # same, with the coverage table
npm run size      # minified and gzipped size of the ESM entry
npm run site      # rebuilds docs/ from site/ and src/
```

There are no dependencies to install. Benchmarks and the comparison table need
the other packages in a scratch directory outside the repository:

```sh
npm i --prefix ../ttyhawk-scratch supports-color is-unicode-supported supports-hyperlinks ci-info
BENCH_DEPS=../ttyhawk-scratch/node_modules npm run bench
BENCH_DEPS=../ttyhawk-scratch/node_modules npm run compare
```

## Adding or changing a rule

1. Find a primary source for the behavior: the terminal's own documentation,
   its source code, or a spec such as no-color.org. Link it in the pull request.
2. Add a test with an injected `env` object. Tests never depend on the terminal
   they run in.
3. Update the precedence list in the README if the order changes, and every
   translation of the README.
4. Keep coverage at 100 percent and the package free of dependencies.

## Style

Plain modern JavaScript with JSDoc, two space indentation, LF line endings.
Keep `index.d.ts` in sync with `src/index.js`.
