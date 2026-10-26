// Offline structural audit for the trusted backend dependency lock.
// npm ci remains mandatory: this audit cannot verify registry authenticity,
// package tarballs, install scripts, or transitive dependency resolution.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';
import {assertBackendInstallSurface, assertNoAlternateBackendLockfile} from './lockfile-install-surface.mjs';

const exactVersion = /^[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?$/;
const sha512 = /^sha512-([A-Za-z0-9+/]+={0,2})$/;
const safeObject = value => value !== null && typeof value === 'object' &&
  !Array.isArray(value);
const sortedKeys = value => Object.keys(value).sort().join('\u0000');

// A link or bundled flag changes the npm installation source even when the
// lock entry also carries a canonical registry tarball and SHA-512 metadata.
// Require review for the mere presence of these markers, including false.
function assertNoUnreviewedSourceMarkers(pkg, path) {
  if (['link', 'inBundle', 'bundled'].some(field => Object.hasOwn(pkg, field))) {
    throw new TypeError(`Unreviewed backend lock link or bundled metadata: ${path}`);
  }
}

// Validate registry package identifiers independently of version selectors.
// Legacy uppercase package names remain valid; paths and aliases do not.
const REGISTRY_PACKAGE_NAME = /^(?:@[A-Za-z0-9][A-Za-z0-9._-]*\/)?[A-Za-z0-9][A-Za-z0-9._-]*$/;
function validRegistryPackageName(name) {
  return typeof name === 'string' && name.length <= 214 &&
    REGISTRY_PACKAGE_NAME.test(name);
}

// npm v3 stores transitive selectors as well as canonical resolved tarballs.
// Prevent local paths, workspaces, Git URLs and npm aliases from escaping the
// registry-only installation policy. Nonstandard selectors need review.
const SAFE_REGISTRY_SELECTOR = /^[A-Za-z0-9*^~<>=.|+_ -]+$/;
function assertRegistryDependencySelectors(entry, path) {
  for (const group of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
    if (!Object.hasOwn(entry, group)) continue;
    if (!safeObject(entry[group])) {
      throw new TypeError(`Invalid backend lock dependency metadata: ${path} / ${group}`);
    }
    for (const [name, selector] of Object.entries(entry[group])) {
      if (!validRegistryPackageName(name) ||
          typeof selector !== 'string' || !selector.trim() || selector.length > 256 ||
          !SAFE_REGISTRY_SELECTOR.test(selector)) {
        throw new TypeError(`Non-registry backend lock dependency selector: ${path} / ${group} / ${name}`);
      }
    }
  }
}

// npm v3 paths may nest scoped *or* unscoped packages under node_modules.
// Check each component instead of assuming an unscoped nested parent.
function validPackagePath(path) {
  if (typeof path !== 'string') return false;
  const segments = path.split('/');
  let index = 0;
  while (index < segments.length) {
    if (segments[index++] !== 'node_modules') return false;
    const scope = segments[index]?.startsWith('@') ? segments[index++] : null;
    const name = segments[index++];
    if (!validRegistryPackageName(scope === null ? name : `${scope}/${name}`)) return false;
  }
  return true;
}

function packageNameFromPath(path) {
  const parts = path.split('/');
  const name = parts.at(-1);
  return parts.at(-2)?.startsWith('@') ? `${parts.at(-2)}/${name}` : name;
}

// npm's canonical registry archive path is tied to BOTH the package name and
// version. An HTTPS npmjs host alone does not prevent a lockfile entry from
// redirecting a dependency to a different npmjs-hosted package tarball.
function isCanonicalRegistryTarball(url, name, version) {
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch { return false; }
  const tarball = name.split('/').at(-1);
  return pathname === `/${name}/-/${tarball}-${version}.tgz`;
}

export function validateBackendLockfile(manifest, lock) {
  if (!safeObject(manifest) || !safeObject(lock) ||
      !safeObject(manifest.dependencies) || !Object.keys(manifest.dependencies).length) {
    throw new TypeError('Invalid backend dependency manifest or lockfile');
  }
  if (lock.lockfileVersion !== 3 || !safeObject(lock.packages) ||
      !safeObject(lock.packages['']) || lock.name !== manifest.name ||
      lock.version !== manifest.version) {
    throw new TypeError('Backend lockfile v3 or root package mismatch');
  }
  const root = lock.packages[''];
  assertBackendInstallSurface(manifest, root);
  assertNoUnreviewedSourceMarkers(root, '<root>');
  assertRegistryDependencySelectors(root, '<root>');
  if (root.name !== manifest.name || root.version !== manifest.version ||
      !safeObject(root.dependencies) ||
      sortedKeys(root.dependencies) !== sortedKeys(manifest.dependencies)) {
    throw new TypeError('Backend direct dependency set differs from package.json');
  }
  for (const [name, version] of Object.entries(manifest.dependencies)) {
    if (!validRegistryPackageName(name) || !exactVersion.test(version) ||
        root.dependencies[name] !== version) {
      throw new TypeError(`Backend direct dependency is not exactly pinned: ${name}`);
    }
    const installed = lock.packages[`node_modules/${name}`];
    if (!safeObject(installed) || installed.version !== version) {
      throw new TypeError(`Missing/mismatched locked backend dependency: ${name}`);
    }
  }
  for (const [path, pkg] of Object.entries(lock.packages)) {
    if (path === '') continue;
    if (!validPackagePath(path) || !safeObject(pkg) ||
        typeof pkg.version !== 'string' || !exactVersion.test(pkg.version)) {
      throw new TypeError(`Invalid backend lock entry: ${path}`);
    }
    assertNoUnreviewedSourceMarkers(pkg, path);
    assertRegistryDependencySelectors(pkg, path);
    let url;
    try { url = new URL(pkg.resolved); } catch {
      throw new TypeError(`Missing/invalid registry URL in backend lock: ${path}`);
    }
    const name = packageNameFromPath(path);
    if (url.protocol !== 'https:' || url.hostname !== 'registry.npmjs.org' ||
        url.username || url.password || url.port || url.search || url.hash ||
        (pkg.name !== undefined && pkg.name !== name) ||
        !isCanonicalRegistryTarball(url, name, pkg.version)) {
      throw new TypeError(`Untrusted package source in backend lock: ${path}`);
    }
    const match = typeof pkg.integrity === 'string' ? sha512.exec(pkg.integrity) : null;
    if (!match || Buffer.from(match[1], 'base64').length !== 64) {
      throw new TypeError(`Missing SHA-512 package integrity in backend lock: ${path}`);
    }
  }
  return {directDependencies: Object.keys(manifest.dependencies).length,
    lockedPackages: Object.keys(lock.packages).length - 1};
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const backend = join(dirname(fileURLToPath(import.meta.url)), '..');
  try {
    assertNoAlternateBackendLockfile(backend);
    const manifest = JSON.parse(readFileSync(join(backend, 'package.json'), 'utf8'));
    const lock = JSON.parse(readFileSync(join(backend, 'package-lock.json'), 'utf8'));
    const result = validateBackendLockfile(manifest, lock);
    console.log(`Backend lock structure OK: ${result.directDependencies} direct, ${result.lockedPackages} locked packages`);
  } catch (error) {
    console.error('Backend lock audit failed:', error.code === 'ENOENT' ?
      `Required backend manifest/lockfile missing: ${error.path} (generate lock via trusted npm, then npm ci)` : error.message);
    process.exitCode = 1;
  }
}
