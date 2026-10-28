// Do not expose a developer's default ADC, Firebase CLI login, or gcloud
// configuration to local demo emulator subprocesses. This does NOT sandbox
// network access or replace an authorized Firebase Emulator review.
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

export function withIsolatedEmulatorHome(environment, run) {
  if (typeof run !== 'function') throw new TypeError('Emulator runner required');
  const home = mkdtempSync(join(tmpdir(), 'matkonkurs-demo-home-'));
  try {
    const isolated = {
      ...environment,
      HOME: home,
      USERPROFILE: home,
      APPDATA: join(home, 'AppData', 'Roaming'),
      LOCALAPPDATA: join(home, 'AppData', 'Local'),
      XDG_CONFIG_HOME: join(home, '.config'),
      XDG_DATA_HOME: join(home, '.local', 'share'),
      XDG_CACHE_HOME: join(home, '.cache'),
      XDG_STATE_HOME: join(home, '.local', 'state'),
      CLOUDSDK_CONFIG: join(home, '.config', 'gcloud')
    };
    return run(isolated);
  } finally {
    rmSync(home, {recursive: true, force: true});
  }
}
