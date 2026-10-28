// Child processes running local Firebase emulators need only host/runtime basics.
// Never forward arbitrary parent credentials, npm/Node flags or cloud settings.
// This complements isolated HOME and pinned demo-only CLI commands; it is not
// a network sandbox or a substitute for reviewing PATH/Java binaries.
const HOST_KEYS = new Set([
  'PATH', 'PATHEXT', 'SYSTEMROOT', 'WINDIR', 'COMSPEC',
  'TEMP', 'TMP', 'TMPDIR', 'LANG', 'LANGUAGE', 'TZ',
  'JAVA_HOME', 'CI', 'TERM', 'COLORTERM', 'NO_COLOR', 'FORCE_COLOR'
]);
const LOCALE_KEY = /^LC_[A-Z0-9_]+$/u;

export function demoEmulatorEnvironment(inherited, project) {
  if (typeof project !== 'string' || !/^demo-[a-z0-9-]+$/u.test(project)) {
    throw new Error('Emulator requires a demo-only project ID');
  }
  if (!inherited || typeof inherited !== 'object' || Array.isArray(inherited)) {
    throw new TypeError('Invalid emulator parent environment');
  }
  const env = {};
  const seen = new Set();
  for (const [key, value] of Object.entries(inherited)) {
    const normalizedKey = key.toUpperCase();
    if (!HOST_KEYS.has(normalizedKey) && !LOCALE_KEY.test(normalizedKey)) continue;
    // On Windows, environment keys are case-insensitive. Refuse ambiguous
    // duplicates rather than let Node or the OS choose one silently.
    if (seen.has(normalizedKey)) {
      throw new TypeError('Ambiguous emulator host environment key');
    }
    seen.add(normalizedKey);
    if (typeof value === 'string') env[key] = value;
  }
  // The Firebase CLI sets its own loopback FIRESTORE_EMULATOR_HOST.
  return {...env, GCLOUD_PROJECT: project, GOOGLE_CLOUD_PROJECT: project,
    GCP_PROJECT: project};
}
