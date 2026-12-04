import { test } from 'node:test';
import assert from 'node:assert/strict';
import { terminalSize, detect } from '../src/index.js';

test('reads columns and rows from the stream', () => {
  assert.deepEqual(terminalSize({ columns: 120, rows: 40 }, { env: {} }), { columns: 120, rows: 40 });
  const r = detect({ isTTY: true, columns: 100, rows: 30 }, { env: {}, platform: 'linux' });
  assert.equal(r.columns, 100);
  assert.equal(r.rows, 30);
});

test('falls back to getWindowSize()', () => {
  assert.deepEqual(terminalSize({ getWindowSize: () => [132, 43] }, { env: {} }), { columns: 132, rows: 43 });
  assert.deepEqual(terminalSize({ columns: 90, getWindowSize: () => [132, 43] }, { env: {} }), { columns: 90, rows: 43 });
});

test('a throwing getWindowSize() is ignored', () => {
  const stream = { getWindowSize() { throw new Error('EBADF'); } };
  assert.deepEqual(terminalSize(stream, { env: { COLUMNS: '70', LINES: '20' } }), { columns: 70, rows: 20 });
});

test('then COLUMNS and LINES', () => {
  assert.deepEqual(terminalSize(null, { env: { COLUMNS: '100', LINES: '50' } }), { columns: 100, rows: 50 });
  assert.deepEqual(terminalSize({ columns: 0, rows: undefined }, { env: { COLUMNS: '77' } }), { columns: 77, rows: 24 });
});

test('invalid values fall back to 80 by 24', () => {
  for (const bad of ['0', '-3', '12.5', 'wide', '']) {
    assert.deepEqual(terminalSize(null, { env: { COLUMNS: bad, LINES: bad } }), { columns: 80, rows: 24 }, bad);
  }
  assert.deepEqual(terminalSize({ columns: NaN, rows: -1 }, { env: {} }), { columns: 80, rows: 24 });
  assert.deepEqual(terminalSize(null, { env: {} }), { columns: 80, rows: 24 });
});
