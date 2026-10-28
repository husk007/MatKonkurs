import test from 'node:test';
import assert from 'node:assert/strict';
import {assertSafeNpmExecutionEnvironment} from './npm-execution-guard.mjs';

const clean = (extra = {}) => ({
  env: {}, home: '/fixture/home', executable: '/fixture/bin/node',
  exists: () => false, ...extra
});

test('clean environment and absent user/global config are accepted', () => {
  assert.equal(assertSafeNpmExecutionEnvironment(clean()), true);
});

test('registry overrides with any casing are rejected without leaking values', () => {
  for (const name of ['NPM_CONFIG_REGISTRY', 'npm_config_registry', 'NpM_cOnFiG_rEgIsTrY']) {
    assert.throws(() => assertSafeNpmExecutionEnvironment(clean({
      env: {[name]: 'https://private.example/SECRET_TOKEN'}
    })), error => error instanceof TypeError && !error.message.includes('SECRET_TOKEN'));
  }
});

test('script shell, userconfig and install policy overrides are blocked', () => {
  for (const name of ['npm_config_script_shell', 'npm_config_userconfig',
    'NPM_CONFIG_IGNORE_SCRIPTS', 'NPM_CONFIG_PACKAGE_LOCK']) {
    assert.throws(() => assertSafeNpmExecutionEnvironment(clean({env: {[name]: ''}})),
      /Unreviewed npm environment/);
  }
});

test('user npmrc is blocked, without exposing its path', () => {
  assert.throws(() => assertSafeNpmExecutionEnvironment(clean({
    exists: path => path === '/fixture/home/.npmrc'
  })), /Unreviewed user or global npmrc/);
});

test('global prefix npmrc is blocked', () => {
  assert.throws(() => assertSafeNpmExecutionEnvironment(clean({
    exists: path => path === '/fixture/etc/npmrc'
  })), /Unreviewed user or global npmrc/);
});

test('NODE_OPTIONS code injection is blocked', () => {
  assert.throws(() => assertSafeNpmExecutionEnvironment(clean({
    env: {NODE_OPTIONS: '--require /tmp/agent.js'}
  })), /Unreviewed Node execution/);
});

test('TLS verification bypass and custom roots are blocked', () => {
  for (const name of ['NODE_TLS_REJECT_UNAUTHORIZED', 'NODE_EXTRA_CA_CERTS']) {
    assert.throws(() => assertSafeNpmExecutionEnvironment(clean({
      env: {[name]: '0'}
    })), /Unreviewed Node execution/);
  }
});


test('NODE_ENV cannot silently omit root dev dependencies during npm ci', () => {
  for (const name of ['NODE_ENV', 'node_env', 'NoDe_EnV']) {
    assert.throws(() => assertSafeNpmExecutionEnvironment(clean({
      env: {[name]: 'production'}
    })), /Unreviewed Node execution/);
  }
  assert.equal(assertSafeNpmExecutionEnvironment(clean({env: {NODE_ENV: ''}})), true);
});

test('NODE_PATH cannot change Node module resolution during npm install scripts', () => {
  for (const name of ['NODE_PATH', 'node_path', 'NoDe_PaTh']) {
    assert.throws(() => assertSafeNpmExecutionEnvironment(clean({
      env: {[name]: '/unreviewed/modules'}
    })), /Unreviewed Node execution/);
  }
  assert.equal(assertSafeNpmExecutionEnvironment(clean({env: {NODE_PATH: ''}})), true);
});

test('empty harmless Node flags and ordinary CI env do not trigger a false positive', () => {
  assert.equal(assertSafeNpmExecutionEnvironment(clean({
    env: {NODE_OPTIONS: '', CI: '1', npm_lifecycle_event: 'test', HTTPS_PROXY: ''}
  })), true);
});

test('invalid preflight inputs fail closed', () => {
  assert.throws(() => assertSafeNpmExecutionEnvironment(clean({env: null})), TypeError);
  assert.throws(() => assertSafeNpmExecutionEnvironment(clean({exists: null})), TypeError);
});
