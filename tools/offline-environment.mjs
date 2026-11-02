import {isProxy} from 'node:util/types';
// Offline regressions do not need access to credentials, cloud project settings,
// npm overrides or arbitrary environment variables from the operator's shell.
// Preserve basic host settings only. This is not an OS/filesystem/network sandbox.
const HOST_KEYS = new Set([
  'PATH', 'PATHEXT', 'SYSTEMROOT', 'WINDIR', 'COMSPEC',
  'TEMP', 'TMP', 'TMPDIR', 'LANG', 'LANGUAGE', 'TZ',
  'JAVA_HOME', 'CI', 'TERM', 'COLORTERM', 'NO_COLOR'
]);
// Do not pass arbitrary LC_* variables: they may contain secrets even when
// their names happen to resemble locale categories. Only POSIX/glibc locale
// categories are required for consistent Node test formatting.
const LOCALE_KEYS = new Set([
  'LC_ALL', 'LC_COLLATE', 'LC_CTYPE', 'LC_MESSAGES', 'LC_MONETARY',
  'LC_NUMERIC', 'LC_TIME', 'LC_PAPER', 'LC_NAME', 'LC_ADDRESS',
  'LC_TELEPHONE', 'LC_MEASUREMENT', 'LC_IDENTIFICATION'
]);

export function offlineChildEnvironment(inherited = process.env) {
  if (isProxy(inherited) || !inherited || typeof inherited !== 'object' || Array.isArray(inherited)) {
    throw new TypeError('Invalid offline parent environment');
  }
  const result = {};
  const seen = new Set();
  // Proxy reflection traps may run even when reading descriptors. Reject proxies
  // above before any introspection or case-normalization.
  // Object.entries(inherited) eagerly invokes ALL enumerable getters,
  // including secret keys that are subsequently filtered out. Inspect own
  // property descriptors first, without evaluating any accessor values.
  for (const [name, field] of Object.entries(Object.getOwnPropertyDescriptors(inherited))) {
    if (!field.enumerable) continue;
    const normalized = name.toUpperCase();
    if (!HOST_KEYS.has(normalized) && !LOCALE_KEYS.has(normalized)) continue;
    if (seen.has(normalized)) {
      throw new TypeError('Ambiguous offline host environment key');
    }
    seen.add(normalized);
    if (!Object.hasOwn(field, 'value')) {
      throw new TypeError('Accessor in offline host environment');
    }
    if (typeof field.value === 'string') result[name] = field.value;
  }
  return result;
}
