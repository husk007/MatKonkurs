// Offline preflight for backend root install-time attack surface. This does
// NOT audit transitive package scripts; npm ci and review remain mandatory.
const UNREVIEWED_GROUPS = [
  'devDependencies', 'optionalDependencies', 'peerDependencies',
  'bundleDependencies', 'bundledDependencies'
];
const INSTALL_LIFECYCLE = new Set([
  'prepublish', 'preprepare', 'prepare', 'postprepare',
  'preinstall', 'install', 'postinstall',
  'prepublishOnly', 'prepack', 'postpack'
]);
const record = value => value !== null && typeof value === 'object' &&
  !Array.isArray(value);

export function assertBackendInstallSurface(manifest, lockRoot) {
  if (!record(manifest) || !record(lockRoot))
    throw new TypeError('Invalid backend root install metadata');
  for (const [label, root] of [['manifest', manifest], ['lockfile', lockRoot]]) {
    for (const group of UNREVIEWED_GROUPS) {
      if (Object.hasOwn(root, group))
        throw new TypeError(`Unreviewed backend ${label} dependency group: ${group}`);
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
