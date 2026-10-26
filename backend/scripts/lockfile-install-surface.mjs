// Offline preflight for backend root install-time attack surface. This does
// NOT audit transitive package scripts; npm ci and review remain mandatory.
import {existsSync} from 'node:fs';
import {join} from 'node:path';

const UNREVIEWED_GROUPS = [
  'devDependencies', 'optionalDependencies', 'peerDependencies',
  'bundleDependencies', 'bundledDependencies'
];
const UNREVIEWED_RESOLUTION = ['overrides', 'workspaces', 'packageExtensions'];
const INSTALL_LIFECYCLE = new Set([
  'prepublish', 'preprepare', 'prepare', 'postprepare',
  'preinstall', 'install', 'postinstall',
  'prepublishOnly', 'prepack', 'postpack'
]);
const record = value => value !== null && typeof value === 'object' &&
  !Array.isArray(value);

// npm-shrinkwrap.json takes precedence over package-lock.json during npm ci.
// A backend .npmrc can also redirect the registry or alter install policy.
// Both must be reviewed explicitly instead of silently overriding the lock.
export function assertNoAlternateBackendLockfile(backendDir) {
  if (typeof backendDir !== 'string' || backendDir.length === 0)
    throw new TypeError('Invalid backend installation directory');
  if (existsSync(join(backendDir, 'npm-shrinkwrap.json')))
    throw new TypeError('Unreviewed npm-shrinkwrap.json overrides backend package-lock.json');
  if (existsSync(join(backendDir, '.npmrc')))
    throw new TypeError('Unreviewed backend .npmrc can alter npm ci resolution');
  return true;
}

export function assertBackendInstallSurface(manifest, lockRoot) {
  if (!record(manifest) || !record(lockRoot))
    throw new TypeError('Invalid backend root install metadata');
  for (const [label, root] of [['manifest', manifest], ['lockfile', lockRoot]]) {
    for (const group of UNREVIEWED_GROUPS) {
      if (Object.hasOwn(root, group))
        throw new TypeError(`Unreviewed backend ${label} dependency group: ${group}`);
    }
    for (const field of UNREVIEWED_RESOLUTION) {
      if (Object.hasOwn(root, field))
        throw new TypeError(`Unreviewed backend ${label} resolution policy: ${field}`);
    }
  }
  if (manifest.scripts !== undefined) {
    if (!record(manifest.scripts)) throw new TypeError('Invalid backend scripts');
    for (const name of Object.keys(manifest.scripts)) {
      if (INSTALL_LIFECYCLE.has(name))
        throw new TypeError(`Backend install lifecycle script is not permitted: ${name}`);
    }
  }
  return true;
}
