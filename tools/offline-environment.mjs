// Offline regressions do not need access to credentials, cloud project settings,
// npm overrides or arbitrary environment variables from the operator's shell.
// Preserve basic host settings only. This is not an OS/filesystem/network sandbox.
const HOST_KEYS = new Set([
  'PATH', 'PATHEXT', 'SYSTEMROOT', 'WINDIR', 'COMSPEC',
  'TEMP', 'TMP', 'TMPDIR', 'LANG', 'LANGUAGE', 'TZ',
  'JAVA_HOME', 'CI', 'TERM', 'COLORTERM', 'NO_COLOR'
]);
const LOCALE_KEY = /^LC_[A-Z0-9_]+$/u;

export function offlineChildEnvironment(inherited = process.env) {
  if (!inherited || typeof inherited !== 'object' || Array.isArray(inherited)) {
    throw new TypeError('Invalid offline parent environment');
  }
  const result = {};
  const seen = new Set();
  for (const [name, value] of Object.entries(inherited)) {
    const normalized = name.toUpperCase();
    if (!HOST_KEYS.has(normalized) && !LOCALE_KEY.test(normalized)) continue;
    if (seen.has(normalized)) {
      throw new TypeError('Ambiguous offline host environment key');
    }
    seen.add(normalized);
    if (typeof value === 'string') result[name] = value;
  }
  return result;
}
