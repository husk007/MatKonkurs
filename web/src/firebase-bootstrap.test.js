import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveFirebaseBootstrap } from './firebase-bootstrap.ts';

const env = {
  VITE_FIREBASE_API_KEY: ' public-web-id ',
  VITE_FIREBASE_AUTH_DOMAIN: 'example.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'test-project',
  VITE_FIREBASE_APP_ID: '1:123:web:abc',
  VITE_APPCHECK_RECAPTCHA_SITE_KEY: 'site-key',
  VITE_APPCHECK_PROVIDER: 'enterprise'
};

test('bootstrap reads public configuration without changing Firebase targets', () => {
  const config = resolveFirebaseBootstrap(env);
  assert.equal(config.configured, true);
  assert.equal(config.config.apiKey, 'public-web-id');
  assert.equal(config.databaseId, '(default)');
  assert.equal(config.appCheckConfigured, true);
  assert.equal(config.appCheckProvider, 'enterprise');
});

test('missing and malformed configuration remains disabled', () => {
  for (const candidate of [{}, { ...env, VITE_FIREBASE_PROJECT_ID: '  ' },
    { ...env, VITE_FIREBASE_APP_ID: null }]) {
    assert.equal(resolveFirebaseBootstrap(candidate).configured, false);
  }
});

test('named database and reCAPTCHA v3 are preserved', () => {
  const config = resolveFirebaseBootstrap({ ...env, VITE_FIRESTORE_DATABASE_ID: 'matkonkurs', VITE_APPCHECK_PROVIDER: 'v3' });
  assert.equal(config.databaseId, 'matkonkurs');
  assert.equal(config.appCheckProvider, 'recaptcha-v3');
});

test('bootstrap does not disclose arbitrary environment values', () => {
  const config = resolveFirebaseBootstrap({ ...env, PRIVATE_SERVICE_ACCOUNT: 'very-secret', VITE_APPCHECK_RECAPTCHA_SITE_KEY: '' });
  assert.equal(config.appCheckConfigured, false);
  assert.doesNotMatch(JSON.stringify(config), /very-secret|PRIVATE_SERVICE_ACCOUNT/);
});
