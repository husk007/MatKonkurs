import test from 'node:test';
import assert from 'node:assert/strict';
import {assertDemoEmulatorCommand} from './demo-emulator-command-guard.mjs';

const admin = () => ({
  command: 'npx', project: 'demo-matkonkurs-backend',
  args: ['--no-install', 'firebase', 'emulators:exec', '--only', 'firestore',
    '--project', 'demo-matkonkurs-backend',
    'npm --prefix backend run test:firestore-emulator']
});
const rules = () => ({
  command: 'npx', project: 'demo-matkonkurs-rules',
  args: ['--no-install', 'firebase', 'emulators:exec', '--only', 'firestore',
    '--project', 'demo-matkonkurs-rules', 'npm run test:firestore']
});

test('accepts exactly the reviewed Admin and Rules demo invocations', () => {
  assert.equal(assertDemoEmulatorCommand(admin()), true);
  assert.equal(assertDemoEmulatorCommand(rules()), true);
});

test('rejects production and unreviewed demo targets', () => {
  for (const project of ['production', 'demo-unreviewed', '', undefined]) {
    assert.throws(() => assertDemoEmulatorCommand({...admin(), project}),
      /Unreviewed Firebase emulator command/);
  }
});

test('rejects missing, duplicate or overridden project flags', () => {
  const variants = [
    admin().args.filter(v => v !== '--project'),
    [...admin().args, '--project', 'production'],
    [...admin().args.slice(0, 5), '--project=production', admin().args[7]],
    [...admin().args.slice(0, 6), 'production', admin().args[7]]
  ];
  for (const args of variants) {
    assert.throws(() => assertDemoEmulatorCommand({...admin(), args}),
      /Unreviewed Firebase emulator command/);
  }
});

test('rejects CLI downloads, other Firebase commands and emulator expansion', () => {
  for (const [index, value] of [[0, '--yes'], [2, 'deploy'],
    [4, 'firestore,functions'], [4, 'auth']]) {
    const item = admin();
    item.args[index] = value;
    assert.throws(() => assertDemoEmulatorCommand(item),
      /Unreviewed Firebase emulator command/);
  }
});

test('rejects changed nested command and swapped project/script pair', () => {
  for (const value of ['firebase deploy', 'npm run test:firestore',
    'npm --prefix backend run test:firestore-emulator; firebase deploy']) {
    const item = admin();
    item.args[7] = value;
    assert.throws(() => assertDemoEmulatorCommand(item),
      /Unreviewed Firebase emulator command/);
  }
  const item = rules();
  item.args[7] = admin().args[7];
  assert.throws(() => assertDemoEmulatorCommand(item),
    /Unreviewed Firebase emulator command/);
});

test('rejects malformed input without exposing argument contents', () => {
  assert.throws(() => assertDemoEmulatorCommand(null), TypeError);
  const args = [...admin().args, 'secret-probe-string'];
  assert.throws(() => assertDemoEmulatorCommand({...admin(), args}), error => {
    assert.ok(!error.message.includes('secret-probe-string'));
    return /Unreviewed Firebase emulator command/.test(error.message);
  });
  assert.throws(() => assertDemoEmulatorCommand({...admin(), command: 'bash'}),
    /Unreviewed Firebase emulator command/);
});
