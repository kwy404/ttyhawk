# Changelog

All notable changes to this project are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## 0.1.1 - 2026-12-04

Fixed: the npm page shows the English README (translations moved to i18n/)

## 0.1.0 (unreleased)

### Added

- `detect()`, `colorLevel()`, `supportsUnicode()`, `supportsHyperlinks()`, `isCI()`, `ciName()` and `terminalSize()`.
- `toColorDepth()` and `fromColorDepth()` to convert between levels and the bit depth of Node's `getColorDepth()`.
- Rules for `NO_COLOR`, `FORCE_COLOR`, `NODE_DISABLE_COLORS`, `CLICOLOR`, `CLICOLOR_FORCE`, `TERM`, `COLORTERM`, `TERM_PROGRAM`, `WT_SESSION`, `VTE_VERSION`, `FORCE_HYPERLINK`, Windows build numbers and eleven CI providers.
- Opt in `--color` and `--hyperlink` command line flags with `argv: true`.
- ESM and CommonJS builds, TypeScript types, zero dependencies.
