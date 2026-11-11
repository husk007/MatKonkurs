#!/usr/bin/env node
// Fills web/.env.production.local with the PUBLIC Firebase web-app config of the project,
// fetched with the Firebase CLI (requires `firebase login` once). Creates the web app in the
// project if it has none. Existing extra keys (App Check, feature flags) are preserved.
//   node tools/deploy/firebase-web-config.mjs [projectId]
import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const FIREBASE_TOOLS = 'firebase-tools@15.34.1';
const project = process.argv[2] || process.env.FIREBASE_PROJECT || 'matkonkurs-wvxq';
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const envFile = join(root, 'web', '.env.production.local');
const cli = (...args) => {
  const out = execFileSync('npx', ['--yes', FIREBASE_TOOLS, ...args, '--project', project, '--json'],
    {encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']});
  const parsed = JSON.parse(out.slice(out.indexOf('{')));
  if (parsed.status !== 'success') throw Error(`firebase ${args[0]}: ${parsed.error || 'błąd'}`);
  return parsed.result;
};

let apps = cli('apps:list', 'WEB');
if (!Array.isArray(apps) || apps.length === 0) {
  console.log('W projekcie nie ma aplikacji Web — tworzę „MatKonkurs WWW”.');
  cli('apps:create', 'WEB', 'MatKonkurs WWW');
  apps = cli('apps:list', 'WEB');
}
const app = apps[0];
const result = cli('apps:sdkconfig', 'WEB', app.appId);
const config = result.sdkConfig || JSON.parse(String(result.fileContents).replace(/^[^{]*/, '').replace(/[^}]*$/, ''));
for (const k of ['apiKey', 'authDomain', 'projectId', 'appId'])
  if (!config[k]) throw Error(`Brak pola ${k} w konfiguracji aplikacji ${app.appId}`);
if (config.projectId !== project) throw Error(`Projekt ${config.projectId} ≠ ${project}`);

const lines = existsSync(envFile) ? readFileSync(envFile, 'utf8').split('\n')
  : readFileSync(join(root, 'web', '.env.example'), 'utf8').split('\n');
const set = {VITE_FIREBASE_API_KEY: config.apiKey, VITE_FIREBASE_AUTH_DOMAIN: config.authDomain,
  VITE_FIREBASE_PROJECT_ID: config.projectId, VITE_FIREBASE_APP_ID: config.appId};
const out = lines.filter(l => !Object.keys(set).some(k => l.startsWith(k + '=')));
out.unshift(...Object.entries(set).map(([k, v]) => `${k}=${v}`));
writeFileSync(envFile, out.join('\n').replace(/\n*$/, '\n'));
console.log(`Zapisano publiczną konfigurację aplikacji „${app.displayName || app.appId}” do web/.env.production.local.`);
