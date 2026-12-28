import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { resetLiveConfig } from '../lib/live.js';

/**
 * Mount check against the real deployment.
 *
 * The bundle is not installed yet, so this drives `apply` with a stand-in
 * context and then calls the registered route handler: it proves the host half
 * reads the live profile patch, seeds the run log from the toolkit artifacts and
 * answers the panel's request. It writes only to a temporary state directory.
 */
const PATHS = {
  toolkitDir: process.env.COMMAND_CODE_TEST_TOOLKIT_DIR || '',
  profilesDir: '/root/.dsh/profiles',
  profile: 'web',
};

const present = Object.entries(PATHS).every(([key, value]) =>
  key === 'profile' || (value !== '' && fs.existsSync(value)),
);

/** Which service a property belongs to, for the inject-contract proxy. */
const SERVICE_PROPERTY = {
  interval: 'std:timer',
  timeout: 'std:timer',
  throttle: 'std:timer',
  debounce: 'std:timer',
  webServer: 'webServer',
};

function context(stateDir, inject) {
  const registered = [];
  const logger = { info() {}, warn() {}, error() {} };
  const declared = new Set(inject ?? []);
  const base = {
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
  // Cordis refuses a service property the plugin did not declare in `inject`
  // with `cannot get property "<name>" without inject`. This proxy reproduces
  // that rule, so a missing declaration fails here instead of in the host.
  const ctx = new Proxy(base, {
    get(target, key) {
      const owner = SERVICE_PROPERTY[key];
      if (typeof key === 'string' && owner !== undefined && !declared.has(owner)) {
        throw new Error(`cannot get property "${key}" without inject`);
      }
      return target[key];
    },
  });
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

test('the host half declares every service it touches as a property', async () => {
  const module = await import('../lib/index.js');
  assert.ok(Array.isArray(module.inject), 'inject is exported');
  assert.ok(module.inject.includes('webServer'), 'webServer is declared');
  assert.ok(module.inject.includes('std:timer'), 'std:timer is declared, because ctx.interval reads it as a property');
});

test('mounting requires a toolkit directory before registering any route', async (t) => {
  const module = await import('../lib/index.js');
  t.after(resetLiveConfig);
  const { ctx, registered } = context(undefined, module.inject);
  for (const config of [module.Config({}), {}, { paths: { toolkitDir: '   ' } }]) {
    resetLiveConfig();
    assert.throws(() => module.apply(ctx, config), /paths\.toolkitDir/);
  }
  assert.equal(registered.length, 0);
});

test('the panel reports the configured toolkit directory', async (t) => {
  const module = await import('../lib/index.js');
  resetLiveConfig();
  t.after(resetLiveConfig);
  const stateDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-mount-path-'));
  t.after(() => fs.rmSync(stateDir, { recursive: true, force: true }));
  const previousHome = process.env.DSH_HOME;
  process.env.DSH_HOME = stateDir;
  t.after(() => {
    if (previousHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = previousHome;
  });
  const toolkitDir = path.join(stateDir, 'my toolkit');
  const profilesDir = path.join(stateDir, 'profiles');
  fs.mkdirSync(toolkitDir);
  fs.mkdirSync(path.join(profilesDir, 'web'), { recursive: true });
  fs.writeFileSync(path.join(profilesDir, 'web', 'cordis.patch.yml'), '- id: llm-pi-ai\n  config:\n    providers: {}\n');
  const { ctx, registered } = context(stateDir, module.inject);
  module.apply(ctx, module.Config({
    paths: { toolkitDir, profilesDir, profile: 'web', stateDir },
    schedule: { enabled: false },
  }));
  const { status, body } = await summary(registered[0].handler);
  assert.equal(status, 200);
  assert.equal(body.health.toolkit.path, toolkitDir);
});

test('mounting without the timer declaration throws the way cordis does', async () => {
  const module = await import('../lib/index.js');
  const stateDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-mount-strict-'));
  const { ctx } = context(stateDir, ['webServer']);
  assert.throws(
    () => module.apply(ctx, module.Config({ paths: { ...PATHS, toolkitDir: path.join(stateDir, 'toolkit'), stateDir }, schedule: { enabled: false } })),
    /cannot get property "interval" without inject/,
  );
});

test('the host half mounts, seeds the log and serves the live catalog', { skip: present ? false : 'the deployment paths are absent' }, async () => {
  const module = await import('../lib/index.js');
  // The live-config cache is keyed by namespace with a 500 ms TTL, so a mount in
  // the previous test would otherwise hand this one another state directory.
  resetLiveConfig();
  const stateDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-mount-'));
  const { ctx, registered } = context(stateDir, module.inject);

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
