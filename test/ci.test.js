// CI detection. Provider variables are the ones each vendor documents for
// its build environment.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isCI, ciName, detect } from '../src/index.js';

const providers = [
  ['GitHub Actions', { GITHUB_ACTIONS: 'true' }],
  ['GitLab CI', { GITLAB_CI: 'true' }],
  ['CircleCI', { CIRCLECI: 'true' }],
  ['Travis CI', { TRAVIS: 'true' }],
  ['Buildkite', { BUILDKITE: 'true' }],
  ['Azure Pipelines', { TF_BUILD: 'True' }],
  ['Jenkins', { JENKINS_URL: 'https://ci.example/', BUILD_ID: '42' }],
  ['TeamCity', { TEAMCITY_VERSION: '2024.03' }],
  ['Bitbucket Pipelines', { BITBUCKET_COMMIT: 'abc123' }],
  ['Vercel', { VERCEL: '1' }],
  ['Vercel', { NOW_BUILDER: '1' }],
  ['Netlify', { NETLIFY: 'true' }],
];

test('each provider is detected by its own variables', () => {
  for (const [name, env] of providers) {
    assert.equal(isCI({ env }), true, name);
    assert.equal(ciName({ env }), name, name);
    const result = detect(null, { env, platform: 'linux' });
    assert.equal(result.isCI, true);
    assert.equal(result.ciName, name);
  }
});

test('generic CI and CONTINUOUS_INTEGRATION', () => {
  assert.equal(isCI({ env: { CI: 'true' } }), true);
  assert.equal(isCI({ env: { CI: '1' } }), true);
  assert.equal(isCI({ env: { CI: 'woodpecker' } }), true);
  assert.equal(ciName({ env: { CI: 'true' } }), null);
  assert.equal(isCI({ env: { CONTINUOUS_INTEGRATION: 'true' } }), true);
});

test('CI=false or CI=0 opts out, even with provider variables', () => {
  assert.equal(isCI({ env: { CI: 'false', GITHUB_ACTIONS: 'true' } }), false);
  assert.equal(ciName({ env: { CI: 'false', GITHUB_ACTIONS: 'true' } }), null);
  assert.equal(isCI({ env: { CI: '0', CONTINUOUS_INTEGRATION: 'true' } }), false);
});

test('empty values do not count', () => {
  assert.equal(isCI({ env: {} }), false);
  assert.equal(isCI({ env: { CI: '' } }), false);
  assert.equal(isCI({ env: { GITHUB_ACTIONS: '' } }), false);
  assert.equal(ciName({ env: { GITHUB_ACTIONS: '' } }), null);
});

test('Jenkins needs both JENKINS_URL and BUILD_ID', () => {
  assert.equal(ciName({ env: { JENKINS_URL: 'https://ci.example/' } }), null);
  assert.equal(isCI({ env: { JENKINS_URL: 'https://ci.example/' } }), false);
  assert.equal(ciName({ env: { BUILD_ID: '1' } }), null);
});

test('the first matching provider wins', () => {
  assert.equal(ciName({ env: { NETLIFY: 'true', GITHUB_ACTIONS: 'true' } }), 'GitHub Actions');
});

test('non string values are converted, null and undefined are absent', () => {
  assert.equal(isCI({ env: { CI: 1 } }), true);
  assert.equal(isCI({ env: { CI: null } }), false);
  assert.equal(isCI({ env: { CI: undefined } }), false);
});

test('a throwing env getter reads as absent (Deno without --allow-env)', () => {
  const env = new Proxy({}, { get() { throw new Error('PermissionDenied'); } });
  assert.equal(isCI({ env }), false);
  assert.deepEqual(detect(null, { env, platform: 'linux' }).colorLevel, 0);
});
