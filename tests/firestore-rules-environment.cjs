'use strict';

// Fail closed before loading the Rules SDK: this suite clears the emulator's
// Firestore database between tests, so a remote/wrong-project target is unsafe.
const RULES_DEMO_PROJECT = 'demo-matkonkurs-rules';
const ERROR = 'WP-07 Rules acceptance requires a loopback Firestore emulator and demo-matkonkurs-rules';

function assertRulesEmulatorEnvironment(env = process.env) {
  const names = ['GCLOUD_PROJECT', 'GOOGLE_CLOUD_PROJECT', 'GCP_PROJECT', 'FIREBASE_PROJECT'];
  const projects = names.map(name => env?.[name]).filter(value => value !== undefined);
  const host = env?.FIRESTORE_EMULATOR_HOST;
  const match = typeof host === 'string' ?
    /^(?:localhost|127\.0\.0\.1|\[::1\]):([0-9]{1,5})$/.exec(host) : null;
  const port = match ? Number(match[1]) : NaN;
  if (!projects.length || projects.some(project => project !== RULES_DEMO_PROJECT) ||
      !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(ERROR);
  }
  return RULES_DEMO_PROJECT;
}

module.exports = {assertRulesEmulatorEnvironment, RULES_DEMO_PROJECT};
