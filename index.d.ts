/**
 * Color support level.
 * - `0` no color
 * - `1` basic 16 colors
 * - `2` 256 colors
 * - `3` truecolor (16 million colors)
 */
export type ColorLevel = 0 | 1 | 2 | 3;

/** Bit depth as returned by Node's `tty.WriteStream#getColorDepth()`. */
export type ColorDepth = 1 | 4 | 8 | 24;

/** The parts of a stream ttyhawk reads. `process.stdout` and `process.stderr` qualify. */
export interface StreamLike {
  isTTY?: boolean;
  columns?: number;
  rows?: number;
  getWindowSize?(): [number, number];
}

export interface DetectOptions {
  /** Environment to read. Defaults to `process.env` (or `Deno.env`), or `{}` in a browser. */
  env?: Record<string, string | undefined>;
  /**
   * Command line flags (`--color`, `--no-color`, `--color=256`, `--hyperlink`...).
   * `true` reads the real arguments (`process.argv.slice(2)` or `Deno.args`), an array is used as given.
   * Off by default, so a library never reacts to flags meant for the host program.
   */
  argv?: boolean | readonly string[];
  /** Platform name as in `process.platform`. Defaults to the current platform. */
  platform?: string;
  /** OS release as in `os.release()`, used for the Windows build number. */
  osRelease?: string;
  /** Overrides `stream.isTTY`. */
  isTTY?: boolean;
}

export interface TerminalSize {
  /** Width in cells. */
  columns: number;
  /** Height in cells. */
  rows: number;
}

export interface Capabilities extends TerminalSize {
  /** Whether the stream is an interactive terminal. */
  isTTY: boolean;
  /** Color support level. */
  colorLevel: ColorLevel;
  /** Whether unicode symbols render. */
  unicode: boolean;
  /** Whether OSC 8 hyperlinks render. */
  hyperlinks: boolean;
  /** Whether the process runs in continuous integration. */
  isCI: boolean;
  /** CI provider name such as `"GitHub Actions"`, or `null`. */
  ciName: CIName | null;
}

/** Names `ciName` can return. */
export type CIName =
  | 'GitHub Actions'
  | 'GitLab CI'
  | 'CircleCI'
  | 'Travis CI'
  | 'Buildkite'
  | 'Azure Pipelines'
  | 'Jenkins'
  | 'TeamCity'
  | 'Bitbucket Pipelines'
  | 'Vercel'
  | 'Netlify';

/** Detects every capability at once. `stream` defaults to `process.stdout`. */
export function detect(stream?: StreamLike | null, options?: DetectOptions): Capabilities;

/** Color support level of a stream. `stream` defaults to `process.stdout`. */
export function colorLevel(stream?: StreamLike | null, options?: DetectOptions): ColorLevel;

/** Whether unicode symbols render. Does not depend on the stream. */
export function supportsUnicode(options?: Pick<DetectOptions, 'env' | 'platform'>): boolean;

/** Whether the terminal renders OSC 8 hyperlinks. `stream` defaults to `process.stdout`. */
export function supportsHyperlinks(stream?: StreamLike | null, options?: DetectOptions): boolean;

/** Whether the process runs in continuous integration. `CI=false` or `CI=0` opts out. */
export function isCI(options?: Pick<DetectOptions, 'env'>): boolean;

/** Name of the detected CI provider, or `null`. */
export function ciName(options?: Pick<DetectOptions, 'env'>): CIName | null;

/** Terminal size from the stream, then `COLUMNS` and `LINES`, then 80 by 24. */
export function terminalSize(stream?: StreamLike | null, options?: Pick<DetectOptions, 'env'>): TerminalSize;

/**
 * Converts a level to a `getColorDepth()` bit depth (0 to 1, 1 to 4, 2 to 8, 3 to 24).
 * @throws {RangeError} when `level` is not 0, 1, 2 or 3.
 */
export function toColorDepth(level: ColorLevel): ColorDepth;

/**
 * Converts a `getColorDepth()` bit depth to a level.
 * @throws {RangeError} when `depth` is not 1, 4, 8 or 24.
 */
export function fromColorDepth(depth: ColorDepth): ColorLevel;
