// WP-07: reject npm configuration outside the reviewed project files before
// running either npm ci. This is a preflight, not a substitute for review of
// installed packages, trust roots, binary paths or the lockfiles themselves.
import {existsSync} from 'node:fs';
import {homedir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const RUNTIME_OVERRIDES = new Set([
  'NODE_OPTIONS', 'NODE_PATH', 'NODE_ENV',
  'NODE_EXTRA_CA_CERTS', 'NODE_TLS_REJECT_UNAUTHORIZED'
]);

export function assertSafeNpmExecutionEnvironment({
  env = process.env, home = homedir(), executable = process.execPath,
  exists = existsSync
} = {}) {
  if (!env || typeof env !== 'object' || typeof home !== 'string' ||
      !home || typeof executable !== 'string' || !executable ||
      typeof exists !== 'function') {
    throw new TypeError('Invalid npm execution preflight input');
  }
  for (const name of Object.keys(env)) {
    const upper = name.toUpperCase();
    // npm honors lowercase and uppercase npm_config_* variables, potentially
    // overriding registry, lockfile policy, scripts, trust settings or config paths.
    if (upper.startsWith('NPM_CONFIG_')) {
      throw new TypeError('Unreviewed npm environment configuration');
    }
    // NODE_PATH can alter module resolution, while NODE_ENV=production makes
    // npm ci omit the root's devDependencies (including Firebase test tools).
    // The other flags can inject code or alter TLS verification in npm's Node
    // subprocess. Reject nonempty values; never print their contents.
    if (RUNTIME_OVERRIDES.has(upper) && env[name] !== undefined &&
        String(env[name]).length > 0) {
      throw new TypeError('Unreviewed Node execution, dependency mode or TLS override');
    }
  }
  // The root/backend .npmrc files are checked by their own preflight guards.
  // npm also reads its default user and global config, outside the checkout.
  // A custom config path is already forbidden by the npm_config_* check.
  const defaultConfigs = [
    join(home, '.npmrc'),
    join(dirname(dirname(executable)), 'etc', 'npmrc')
  ];
  if (defaultConfigs.some(path => exists(path))) {
    throw new TypeError('Unreviewed user or global npmrc file');
  }
  return true;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    assertSafeNpmExecutionEnvironment();
    console.log('Npm execution environment preflight OK (limited local checks)');
  } catch (error) {
    // Do not reveal environment values, tokens or unreviewed config contents.
    console.error('Npm execution environment preflight failed: ' + error.message);
    process.exitCode = 1;
  }
}
