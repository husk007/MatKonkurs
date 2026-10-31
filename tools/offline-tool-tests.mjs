import {readdirSync, statSync} from 'node:fs';
import {join, resolve} from 'node:path';

// Keep operator audits and runner regressions on the offline test plan as new tests arrive.
// These directories contain dependency-free Node tests; SDK/emulator suites live elsewhere.
const testDirectories = ['tools', 'tools/attempt-backfill'];

export function discoverOfflineToolTests(root) {
  const files = [];
  for (const relativeDir of testDirectories) {
    const directory = resolve(root, relativeDir);
    if (!statSync(directory, {throwIfNoEntry: false})?.isDirectory()) {
      throw new Error(`Missing offline tool test directory: ${relativeDir}`);
    }
    const tests = readdirSync(directory, {withFileTypes: true})
      .filter(entry => entry.isFile() && /\.test\.(?:mjs|cjs|js)$/.test(entry.name))
      .map(entry => join(directory, entry.name));
    if (!tests.length) throw new Error(`Empty offline tool test directory: ${relativeDir}`);
    files.push(...tests);
  }
  return files.sort();
}
