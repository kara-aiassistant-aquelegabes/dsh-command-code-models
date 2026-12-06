import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRouteHandler } from '../lib/route.js';
import { createRunLog } from '../lib/runs.js';

const HOST = '127.0.0.1:3079';

function request({ url = '/command-code-models/summary', method = 'GET', headers = {}, body } = {}) {
  const req = new EventEmitter();
  req.url = url;
  req.method = method;
  req.headers = { host: HOST, accept: 'application/json', ...headers };
  if (body !== undefined) {
    setImmediate(() => {
      req.emit('data', Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)));
      req.emit('end');
    });
  } else {
    setImmediate(() => req.emit('end'));
  }
  req.destroy = () => {};
  return req;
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
    json() {
      return JSON.parse(this.body);
    },
  };
}

function fixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-route-'));
  const runs = createRunLog({ file: path.join(dir, 'runs.ndjson'), seenFile: path.join(dir, 'seen.json') });
  runs.append({
    id: 'run-1',
    startedAt: '2026-12-06T06:00:00.000Z',
    finishedAt: '2026-12-06T06:02:00.000Z',
    mode: 'refresh',
    trigger: 'schedule',
    status: 'ok',
    steps: [{ name: 'drift', exit: 0, seconds: 3 }],
    diff: { added: [{ id: 'a' }], removed: [], changed: [], destructive: [], counts: {} },
  });
  const calls = [];
  let running = false;
  let pending = null;
  const pipeline = {
    isRunning: () => running,
    async start(input) {
      calls.push(['start', input]);
      return { id: 'run-2' };
    },
    async applyPending() {
      calls.push(['applyPending']);
      pending = null;
      return { ok: true, entry: { id: 'run-3' } };
    },
    pending: () => pending,
    clearPending: () => {
      calls.push(['clearPending']);
      pending = null;
    },
    readLog: (id, tail) => (id === 'run-1' ? 'linha1\nlinha2\n' : undefined),
  };
  const handler = createRouteHandler({
    runs,
    pipeline,
    configOf: () => ({ schedule: { enabled: true, policy: 'additions-only' } }),
    scheduleOf: () => ({ enabled: true, nextRunAt: '2026-12-13T06:00:00.000Z' }),
    catalog: () => ({
      models: [{ id: 'x', route: 'r', name: 'X', contextWindow: 1, maxTokens: 1, vision: true, ladder: [], price: { input: 0.3, output: 1.2, cacheRead: 0.06, cacheWrite: null, free: false, peak: false, deal: null } }],
      prices: { missing: ['z/none'], currency: 'USD', unit: 1000000 },
    }),
    health: () => ({ version: '0.1.0', toolkit: { missing: [] } }),
    version: '0.1.0',
    readLog: pipeline.readLog,
  });
  return {
    dir,
    runs,
    calls,
    handler,
    setRunning(value) {
      running = value;
    },
    setPending(value) {
      pending = value;
    },
  };
}

async function call(handler, options) {
  const res = response();
  await handler(request(options), res);
  return res;
}

test('a cross-site caller is refused before anything runs', async () => {
  const context = fixture();
  const res = await call(context.handler, { headers: { 'sec-fetch-site': 'cross-site' } });
  assert.equal(res.statusCode, 403);
});

test('a foreign origin is refused, the host origin passes', async () => {
  const context = fixture();
  const bad = await call(context.handler, { headers: { origin: 'https://evil.example' } });
  assert.equal(bad.statusCode, 403);
  const good = await call(context.handler, { headers: { origin: `http://${HOST}` } });
  assert.equal(good.statusCode, 200);
});

test('an unknown route is a 404 and a foreign method a 405', async () => {
  const context = fixture();
  const missing = await call(context.handler, { url: '/command-code-models/nope' });
  assert.equal(missing.statusCode, 404);
  const wrong = await call(context.handler, { url: '/command-code-models/summary', method: 'PUT' });
  assert.equal(wrong.statusCode, 405);
  assert.equal(wrong.headers.allow, 'GET, POST');
});

test('summary carries the schedule, the run, the models and the unread flag', async () => {
  const context = fixture();
  const res = await call(context.handler, {});
  assert.equal(res.statusCode, 200);
  const body = res.json();
  assert.equal(body.schedule.nextRunAt, '2026-12-13T06:00:00.000Z');
  assert.equal(body.lastRun.id, 'run-1');
  assert.equal(body.models.length, 1);
  assert.equal(body.models[0].price.input, 0.3, 'the summary carries the price with the model');
  assert.deepEqual(body.prices, { missing: ['z/none'], currency: 'USD', unit: 1000000 });
  assert.equal(body.unread, true);
  assert.equal(body.running, null);
  assert.equal(body.pending, null);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('the badge view is small and never leaks the model list', async () => {
  const context = fixture();
  const res = await call(context.handler, { url: '/command-code-models/summary?fields=badge' });
  const body = res.json();
  assert.deepEqual(body, { unread: true, running: false, pending: false });
});

test('a manual run is accepted, named by an allowlist and started once', async () => {
  const context = fixture();
  const bad = await call(context.handler, {
    url: '/command-code-models/run',
    method: 'POST',
    body: { mode: 'rm -rf' },
    headers: { 'content-type': 'application/json' },
  });
  assert.equal(bad.statusCode, 400);
  const res = await call(context.handler, {
    url: '/command-code-models/run',
    method: 'POST',
    body: { mode: 'check' },
    headers: { 'content-type': 'application/json' },
  });
  assert.equal(res.statusCode, 202);
  assert.deepEqual(context.calls.at(-1), ['start', { mode: 'check', trigger: 'manual', policy: undefined }]);
});

test('a run may carry a one-shot policy, and only from the allowlist', async () => {
  const context = fixture();
  const bad = await call(context.handler, {
    url: '/command-code-models/run',
    method: 'POST',
    body: { mode: 'refresh', policy: 'delete-everything' },
  });
  assert.equal(bad.statusCode, 400);

  const res = await call(context.handler, {
    url: '/command-code-models/run',
    method: 'POST',
    body: { mode: 'refresh', policy: 'all' },
  });
  assert.equal(res.statusCode, 202);
  assert.equal(res.json().policy, 'all');
  assert.deepEqual(context.calls.at(-1), ['start', { mode: 'refresh', trigger: 'manual', policy: 'all' }]);
});

test('a run while one is in flight is a conflict', async () => {
  const context = fixture();
  context.setRunning(true);
  const res = await call(context.handler, {
    url: '/command-code-models/run',
    method: 'POST',
    body: { mode: 'refresh' },
  });
  assert.equal(res.statusCode, 409);
  assert.equal(context.calls.length, 0);
});

test('pending apply and discard are separate actions, and idle means 409', async () => {
  const context = fixture();
  const idle = await call(context.handler, { url: '/command-code-models/pending', method: 'POST', body: { action: 'apply' } });
  assert.equal(idle.statusCode, 409);

  context.setPending({ runId: 'run-1', diff: {} });
  const bad = await call(context.handler, { url: '/command-code-models/pending', method: 'POST', body: { action: 'destroy' } });
  assert.equal(bad.statusCode, 400);

  const discard = await call(context.handler, { url: '/command-code-models/pending', method: 'POST', body: { action: 'discard' } });
  assert.equal(discard.statusCode, 200);
  assert.deepEqual(context.calls.at(-1), ['clearPending']);

  context.setPending({ runId: 'run-1', diff: {} });
  const applied = await call(context.handler, { url: '/command-code-models/pending', method: 'POST', body: { action: 'apply' } });
  assert.equal(applied.statusCode, 200);
  assert.deepEqual(context.calls.at(-1), ['applyPending']);
  assert.equal(applied.json().ok, true);
});

test('reading the log validates the run id and reports a missing one', async () => {
  const context = fixture();
  const traversal = await call(context.handler, { url: '/command-code-models/log?run=../../etc/passwd' });
  assert.equal(traversal.statusCode, 400);
  const found = await call(context.handler, { url: '/command-code-models/log?run=run-1' });
  assert.equal(found.statusCode, 200);
  assert.match(found.json().text, /linha1/);
  const missing = await call(context.handler, { url: '/command-code-models/log?run=run-404' });
  assert.equal(missing.statusCode, 404);
});

test('seen clears the unread flag', async () => {
  const context = fixture();
  const res = await call(context.handler, { url: '/command-code-models/seen', method: 'POST', body: {} });
  assert.equal(res.statusCode, 200);
  assert.equal(res.json().seen, 'run-1');
  const summary = await call(context.handler, {});
  assert.equal(summary.json().unread, false);
});

test('health is readable without touching the providers', async () => {
  const context = fixture();
  const res = await call(context.handler, { url: '/command-code-models/health' });
  assert.equal(res.statusCode, 200);
  assert.equal(res.json().route, true);
});

test('a body above the cap is refused', async () => {
  const context = fixture();
  const res = await call(context.handler, {
    url: '/command-code-models/run',
    method: 'POST',
    body: JSON.stringify({ mode: 'check', pad: 'x'.repeat(9000) }),
  });
  assert.equal(res.statusCode, 413);
});

test('malformed JSON is a bad request, not a crash', async () => {
  const context = fixture();
  const res = await call(context.handler, { url: '/command-code-models/run', method: 'POST', body: '{oops' });
  assert.equal(res.statusCode, 400);
});
