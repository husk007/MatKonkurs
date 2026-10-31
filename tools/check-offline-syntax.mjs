// Parse Node/backend modules, browser JavaScript and local tools without importing SDKs.
// A passing syntax sweep does NOT establish dependency, emulator or runtime health.
import {readdirSync, statSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {offlineChildEnvironment} from './offline-environment.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIRECTORIES = Object.freeze([
  'backend/src', 'backend/scripts', 'backend/test', 'backend/emulator-tests',
  'shared', 'tools', 'tools/attempt-backfill', 'tools/firebase',
  'tools/source-importer/src', 'tools/source-importer/test',
  'tests', 'web', 'web/src'
]);
const REQUIRED = Object.freeze([
  'backend/src/generation-core.mjs', 'backend/src/firebase-runtime.mjs',
  'backend/src/gemini-model-ports.mjs', 'backend/test/generation-core.test.mjs',
  'shared/generator-protocol.mjs',
  'tools/run-offline-tests.mjs', 'tools/attempt-backfill/create-only.mjs',
  'tools/source-importer/src/indexer.mjs', 'tools/source-importer/test/indexer.test.mjs',
  'tools/firebase/certificate-parser.cjs', 'tests/security-model.static.test.cjs',
  'web/vite.config.js', 'web/src/main.js'
]);

export function collectOfflineSyntaxFiles(root = ROOT) {
  const files = [];
  for (const relativeDir of DIRECTORIES) {
    const dir = resolve(root, relativeDir);
    if (!statSync(dir, {throwIfNoEntry: false})?.isDirectory()) {
      throw new Error(`Missing syntax source directory: ${relativeDir}`);
    }
    const found = readdirSync(dir, {withFileTypes: true})
      .filter(entry => entry.isFile() && /\.(?:mjs|cjs|js)$/.test(entry.name))
      .map(entry => join(dir, entry.name));
    if (!found.length) throw new Error(`Empty syntax source directory: ${relativeDir}`);
    files.push(...found);
  }
  for (const relativePath of REQUIRED) {
    if (!statSync(resolve(root, relativePath), {throwIfNoEntry: false})?.isFile()) {
      throw new Error(`Missing mandatory syntax target: ${relativePath}`);
    }
  }
  return files.sort();
}

export function checkOfflineSyntaxFiles(files, {
  run = spawnSync, log = console.log, environment = process.env
} = {}) {
  if (!Array.isArray(files) || !files.length || files.some(file => typeof file !== 'string')) {
    throw new TypeError('Missing syntax targets');
  }
  const env = offlineChildEnvironment(environment);
  let passed = 0;
  const failed = [];
  for (const file of files) {
    let result;
    try {
      result = run(process.execPath, ['--check', file], {
        stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8',
        env, timeout: 10_000, maxBuffer: 1024 * 1024
      });
    } catch (error) { result = {error}; }
    if (!result?.error && result?.status === 0) {
      passed++;
    } else {
      failed.push(file);
      log(`[syntax] FAIL ${file}: ${result?.error?.message ?? `exit ${result?.status ?? 'unknown'}`}`);
      if (result?.stderr) log(result.stderr);
    }
  }
  log(`[syntax] ${passed}/${files.length} modules parsed (no imports executed).`);
  return {passed, failed, total: files.length};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (Number(process.versions.node.split('.')[0]) < 22) {
      throw new Error('Syntax sweep requires Node >=22');
    }
    if (checkOfflineSyntaxFiles(collectOfflineSyntaxFiles()).failed.length) {
      process.exitCode = 1;
    }
  } catch (error) {
    console.error(`[syntax] PRECHECK FAILED: ${error.message}`);
    process.exitCode = 1;
  }
}
