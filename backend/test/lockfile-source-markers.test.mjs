import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBackendLockfile} from '../scripts/check-lockfile.mjs';

// Synthetic, fully registry-resolved graph: no npm network or SDK required.
const manifest = {name: '@matkonkurs/backend', version: '0.1.0',
  dependencies: {'@google/genai': '2.30.0'}};
const freshLock = () => ({name: manifest.name, version: manifest.version,
  lockfileVersion: 3, packages: {
    '': {name: manifest.name, version: manifest.version,
      dependencies: {...manifest.dependencies}},
    'node_modules/@google/genai': {version: '2.30.0',
      resolved: 'https://registry.npmjs.org/@google/genai/-/genai-2.30.0.tgz',
      integrity: `sha512-${Buffer.alloc(64, 7).toString('base64')}`}
  }});

test('canonical backend lock remains valid without source markers', () => {
  assert.deepEqual(validateBackendLockfile(manifest, freshLock()),
    {directDependencies: 1, lockedPackages: 1});
});

for (const location of ['', 'node_modules/@google/genai']) {
  for (const field of ['link', 'inBundle', 'bundled']) {
    for (const value of [false, true]) {
      test(`rejects ${field}=${value} at ${location || '<root>'}`, () => {
        const lock = freshLock();
        lock.packages[location][field] = value;
        assert.throws(() => validateBackendLockfile(manifest, lock),
          /Unreviewed backend lock link or bundled metadata/);
      });
    }
  }
}
