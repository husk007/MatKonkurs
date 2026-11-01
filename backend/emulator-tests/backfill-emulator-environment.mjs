// Only synthetic, local Firestore Admin acceptance is permitted here.
// Keep this dependency-free and execute it before importing Firebase SDK.
export const BACKFILL_DEMO_PROJECT = 'demo-matkonkurs-backend';
const GATE_ERROR = 'WP-07 backfill acceptance requires a loopback Firestore emulator and demo-matkonkurs-backend';

export function assertBackfillEmulatorEnvironment(env = process.env) {
  const projects = [env.GCLOUD_PROJECT, env.GOOGLE_CLOUD_PROJECT].filter(value => value !== undefined);
  const host = env.FIRESTORE_EMULATOR_HOST;
  const match = typeof host === 'string' ?
    /^(?:127\.0\.0\.1|localhost|\[::1\]):([0-9]{1,5})$/.exec(host) : null;
  const port = match ? Number(match[1]) : NaN;
  if (!projects.length || projects.some(project => project !== BACKFILL_DEMO_PROJECT) ||
      !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(GATE_ERROR);
  }
  return BACKFILL_DEMO_PROJECT;
}
