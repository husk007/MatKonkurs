// Root npm ci preflight: protect the reviewed Firestore test lockfile from
// alternate local resolution inputs. Does not audit transitive tarball content.
import {existsSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {dirname, resolve} from 'node:path';

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const exactVersion = /^[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?$/;
const packageName = /^(?:@[A-Za-z0-9][A-Za-z0-9._-]*\/)?[A-Za-z0-9][A-Za-z0-9._-]*$/;
const forbiddenGroups = ['dependencies', 'optionalDependencies', 'peerDependencies',
  'bundleDependencies', 'bundledDependencies'];
const forbiddenPolicy = ['overrides', 'workspaces', 'packageExtensions'];
const lifecycle = new Set(['prepublish', 'preprepare', 'prepare', 'postprepare',
  'preinstall', 'install', 'postinstall', 'prepublishOnly', 'prepack', 'postpack']);

export function validateRootInstallSurface(manifest, lock) {
  if (!object(manifest) || !object(lock) || manifest.name !== 'matkonkurs-firestore-tests' ||
      lock.name !== manifest.name || lock.lockfileVersion !== 3 || !object(lock.packages) ||
      !object(lock.packages['']) || lock.packages[''].name !== manifest.name) {
    throw new TypeError('Root npm manifest/lockfile identity or version mismatch');
  }
  const root = lock.packages[''];
  for (const [source, value] of [['manifest', manifest], ['lockfile', root]]) {
    for (const group of forbiddenGroups) {
      if (Object.hasOwn(value, group))
        throw new TypeError('Unreviewed root ' + source + ' dependency group: ' + group);
    }
    for (const field of forbiddenPolicy) {
      if (Object.hasOwn(value, field))
        throw new TypeError('Unreviewed root ' + source + ' resolution policy: ' + field);
    }
  }
  if (manifest.scripts !== undefined) {
    if (!object(manifest.scripts)) throw new TypeError('Invalid root scripts');
    for (const name of Object.keys(manifest.scripts)) {
      if (lifecycle.has(name)) throw new TypeError('Root lifecycle script requires review: ' + name);
    }
  }
  if (!object(manifest.devDependencies) || !object(root.devDependencies) ||
      !Object.keys(manifest.devDependencies).length ||
      Object.keys(manifest.devDependencies).sort().join('\0') !==
        Object.keys(root.devDependencies).sort().join('\0')) {
    throw new TypeError('Root direct dependency set differs from reviewed lockfile');
  }
  for (const [name, version] of Object.entries(manifest.devDependencies)) {
    if (!packageName.test(name) || name.length > 214 || typeof version !== 'string' ||
        !exactVersion.test(version) || root.devDependencies[name] !== version ||
        !object(lock.packages['node_modules/' + name]) ||
        lock.packages['node_modules/' + name].version !== version) {
      throw new TypeError('Root direct dependency missing or not pinned: ' + name);
    }
  }
  return {directDependencies: Object.keys(manifest.devDependencies).length};
}

export function auditRootInstallFiles(rootDir) {
  if (typeof rootDir !== 'string' || !rootDir) throw new TypeError('Invalid checkout root');
  for (const name of ['npm-shrinkwrap.json', '.npmrc']) {
    if (existsSync(join(rootDir, name))) {
      throw new TypeError('Unreviewed root ' + name + ' can change npm ci resolution');
    }
  }
  const manifest = JSON.parse(readFileSync(join(rootDir, 'package.json'), 'utf8'));
  const lock = JSON.parse(readFileSync(join(rootDir, 'package-lock.json'), 'utf8'));
  return validateRootInstallSurface(manifest, lock);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
    const result = auditRootInstallFiles(root);
    console.log('Root npm install surface OK: ' + result.directDependencies + ' pinned dev dependencies');
  } catch (error) {
    console.error('Root npm install preflight failed: ' + error.message);
    process.exitCode = 1;
  }
}
