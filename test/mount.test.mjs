import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * Mount check against the real deployment.
 *
 * The bundle is not installed yet, so this drives `apply` with a stand-in
 * context and then calls the registered route handler: it proves the host half
 * reads the live profile patch, seeds the run log from the toolkit artifacts and
 * answers the panel's request. It writes only to a temporary state directory.
 */
const PATHS = {
  toolkitDir: '/app/data/command-code',
  profilesDir: '/root/.dsh/profiles',
  profile: 'web',
};

const present = Object.entries(PATHS).every(([key, value]) =>
  key === 'profile' ? true : fs.existsSync(value),
);

function context(stateDir) {
  const registered = [];
  const logger = { info() {}, warn() {}, error() {} };
  const ctx = {
    logger: () => logger,
    get: () => undefined,
    on: () => undefined,
    effect(fn) {
      return fn();
    },
    interval() {
      return () => {};
    },
    webServer: {
      register(descriptor) {
        registered.push(descriptor);
        return () => {};
      },
    },
  };
  return { ctx, registered };
}

function response() {
  const headers = {};
  return {
    statusCode: 0,
    headers,
    body: '',
    setHeader(name, value) {
      headers[name.toLowerCase()] = value;
    },
    end(chunk) {
      this.body = String(chunk ?? '');
    },
  };
}

async function summary(handler) {
  const req = {
    url: '/command-code-models/summary',
    method: 'GET',
    headers: { host: '127.0.0.1:3079' },
    on() {},
  };
  const res = response();
  await handler(req, res);
  return { status: res.statusCode, body: JSON.parse(res.body) };
}

test('the host half mounts, seeds the log and serves the live catalog', { skip: present ? false : 'the deployment paths are absent' }, async () => {
  const module = await import('../lib/index.js');
  const stateDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-mount-'));
  const { ctx, registered } = context(stateDir);

  module.apply(
    ctx,
    module.Config({
      paths: { ...PATHS, stateDir },
      schedule: { enabled: false, weekday: 0, time: '03:00', timeZone: 'America/Sao_Paulo', policy: 'additions-only', catchUp: true },
      run: { prove: true, timeoutMinutes: 45, verifyAfterApply: false },
      panel: { refreshSeconds: 30 },
    }),
  );

  assert.equal(registered.length, 1, 'one prefix route is registered');
  assert.equal(registered[0].path, '/command-code-models');
  assert.equal(registered[0].kind, 'prefix');
  assert.equal(fs.existsSync(path.join(stateDir, 'runs.ndjson')), true, 'the seeded run log exists');

  const { status, body } = await summary(registered[0].handler);
  assert.equal(status, 200);
  assert.equal(body.schedule.enabled, false);
  assert.equal(body.schedule.nextRunAt, null);
  assert.ok(body.models.length > 0, 'the live profile patch carries models');
  assert.ok(body.models.every((model) => model.id.length > 0 && model.route.length > 0));
  assert.ok(body.models.some((model) => model.route === 'command-code-goat'));
  assert.ok(body.models.some((model) => model.vision === true), 'at least one proven vision model');
  assert.ok(body.lastRun !== null, 'the panel opens with a date, not "never"');
  assert.equal(body.lastRun.seeded, true);
  assert.equal(body.health.profile.readable, true);
  assert.equal(body.health.credential.configured, true);
  assert.deepEqual(body.health.toolkit.missing, []);
  assert.deepEqual(body.health.skillScripts.missing, []);
  assert.equal(body.health.stateDir.writable, true);
  assert.equal(body.pending, null);
});
