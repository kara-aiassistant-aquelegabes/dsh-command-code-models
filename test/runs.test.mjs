import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { alive, createRunLog, seedFromToolkit } from '../lib/runs.js';

function scratch() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'cc-runs-'));
}

test('append and read keep newest first, offset pages backwards', () => {
  const dir = scratch();
  const log = createRunLog({ file: path.join(dir, 'runs.ndjson') });
  for (let index = 0; index < 5; index += 1) {
    log.append({ id: `run-${index}`, startedAt: `2026-12-0${index + 1}T03:00:00.000Z`, status: 'ok', mode: 'refresh' });
  }
  const page = log.read({ limit: 2 });
  assert.equal(page.total, 5);
  assert.deepEqual(page.entries.map((entry) => entry.id), ['run-4', 'run-3']);
  const second = log.read({ limit: 2, offset: 2 });
  assert.deepEqual(second.entries.map((entry) => entry.id), ['run-2', 'run-1']);
});

test('a torn last line from a crash does not poison the log', () => {
  const dir = scratch();
  const file = path.join(dir, 'runs.ndjson');
  fs.writeFileSync(file, `${JSON.stringify({ id: 'a', status: 'ok' })}\n{"id":"b","stat`);
  const log = createRunLog({ file });
  assert.deepEqual(log.all().map((entry) => entry.id), ['a']);
});

test('update patches the entry in place', () => {
  const dir = scratch();
  const log = createRunLog({ file: path.join(dir, 'runs.ndjson') });
  log.append({ id: 'a', startedAt: 'x', status: 'running' });
  log.update('a', { status: 'ok', finishedAt: 'y' });
  assert.equal(log.last().status, 'ok');
  assert.equal(log.update('missing', { status: 'ok' }), undefined);
});

test('lastRefreshAt ignores checks, failures and interruptions', () => {
  const dir = scratch();
  const log = createRunLog({ file: path.join(dir, 'runs.ndjson') });
  log.append({ id: '1', mode: 'refresh', status: 'ok', startedAt: '2026-11-01T00:00:00.000Z', finishedAt: '2026-11-01T00:10:00.000Z' });
  log.append({ id: '2', mode: 'check', status: 'ok', startedAt: '2026-11-30T00:00:00.000Z', finishedAt: '2026-11-30T00:00:10.000Z' });
  log.append({ id: '3', mode: 'refresh', status: 'failed', startedAt: '2026-12-01T00:00:00.000Z', finishedAt: '2026-12-01T00:01:00.000Z' });
  assert.equal(log.lastRefreshAt(), '2026-11-01T00:10:00.000Z');
  log.append({ id: '4', mode: 'refresh', status: 'ok', startedAt: '2026-12-02T00:00:00.000Z', finishedAt: '2026-12-02T00:05:00.000Z' });
  assert.equal(log.lastRefreshAt(), '2026-12-02T00:05:00.000Z');
});

test('a run whose process is gone is marked interrupted, a live one is left alone', () => {
  const dir = scratch();
  const log = createRunLog({ file: path.join(dir, 'runs.ndjson') });
  log.append({ id: 'dead', startedAt: '2026-12-01T00:00:00.000Z', mode: 'refresh', status: 'running', pid: 999_999_999 });
  log.append({ id: 'live', startedAt: '2026-12-01T00:00:00.000Z', mode: 'refresh', status: 'running', pid: process.pid });
  const changed = log.markInterrupted();
  assert.deepEqual(changed.map((entry) => entry.id), ['dead']);
  assert.equal(log.all()[0].status, 'interrupted');
  assert.equal(log.running().id, 'live');
  assert.equal(alive(process.pid), true);
  assert.equal(alive(999_999_999), false);
});

test('the log trims by entry count and by bytes', () => {
  const dir = scratch();
  const small = createRunLog({ file: path.join(dir, 'count.ndjson'), maxEntries: 3 });
  for (let index = 0; index < 6; index += 1) small.append({ id: `r${index}`, status: 'ok' });
  assert.deepEqual(small.all().map((entry) => entry.id), ['r3', 'r4', 'r5']);

  const tight = createRunLog({ file: path.join(dir, 'bytes.ndjson'), capBytes: 400, maxEntries: 100 });
  for (let index = 0; index < 20; index += 1) tight.append({ id: `r${index}`, status: 'ok', note: 'x'.repeat(40) });
  const kept = tight.all();
  assert.ok(kept.length >= 1 && kept.length < 20, `kept ${kept.length}`);
  assert.equal(kept.at(-1).id, 'r19');
});

test('seen marker round-trips and survives a missing file', () => {
  const dir = scratch();
  const log = createRunLog({ file: path.join(dir, 'runs.ndjson'), seenFile: path.join(dir, 'seen.json') });
  assert.equal(log.seenId(), undefined);
  log.markSeen('run-1');
  assert.equal(log.seenId(), 'run-1');
  const bare = createRunLog({ file: path.join(dir, 'other.ndjson') });
  bare.markSeen('x');
  assert.equal(bare.seenId(), undefined);
});

test('the seed entry comes from the toolkit artifacts', () => {
  const dir = scratch();
  fs.writeFileSync(
    path.join(dir, 'summary.json'),
    JSON.stringify({ generatedAt: '2026-11-05T00:06:38.490Z', routes: { 'command-code-goat': 61 }, withVision: 47, excluded: ['a', 'b'] }),
  );
  const seed = seedFromToolkit({ dataDir: dir });
  assert.equal(seed.startedAt, '2026-11-05T00:06:38.490Z');
  assert.equal(seed.seeded, true);
  assert.equal(seed.mode, 'refresh');
  assert.equal(seed.counts.excluded, 2);
  assert.equal(seedFromToolkit({ dataDir: path.join(dir, 'empty') }), null);
});

test('without summary.json the seed falls back to the generated block mtime', () => {
  const dir = scratch();
  fs.writeFileSync(path.join(dir, 'bloco.yaml'), 'llm-pi-ai:\n  providers: {}\n');
  const seed = seedFromToolkit({ dataDir: dir });
  assert.ok(seed !== null);
  assert.equal(Number.isNaN(Date.parse(seed.startedAt)), false);
});

test('lastAttempt sees a failed refresh and consecutiveFailures counts it', () => {
  const dir = scratch();
  const log = createRunLog({ file: path.join(dir, 'runs.ndjson') });
  log.append({ id: 'ok-1', mode: 'refresh', status: 'ok', startedAt: '2026-12-06T06:00:00.000Z', finishedAt: '2026-12-06T06:05:00.000Z' });
  log.append({ id: 'bad-1', mode: 'refresh', status: 'failed', startedAt: '2026-12-13T06:00:00.000Z', finishedAt: '2026-12-13T06:00:05.000Z' });
  log.append({ id: 'bad-2', mode: 'refresh', status: 'failed', startedAt: '2026-12-13T06:00:35.000Z', finishedAt: '2026-12-13T06:00:40.000Z' });

  assert.equal(log.lastAttempt().id, 'bad-2');
  assert.equal(log.consecutiveFailures(), 2);
  assert.equal(log.lastRefreshAt(), '2026-12-06T06:05:00.000Z', 'a failure is not a refresh');
});

test('a success clears the failure count and an interrupted run is skipped', () => {
  const dir = scratch();
  const log = createRunLog({ file: path.join(dir, 'runs.ndjson') });
  log.append({ id: 'bad', mode: 'refresh', status: 'failed', startedAt: '2026-12-13T06:00:00.000Z', finishedAt: '2026-12-13T06:00:05.000Z' });
  assert.equal(log.consecutiveFailures(), 1);

  log.append({ id: 'cut', mode: 'refresh', status: 'interrupted', startedAt: '2026-12-13T06:01:00.000Z', finishedAt: '2026-12-13T06:01:30.000Z' });
  assert.equal(log.consecutiveFailures(), 1, 'a harness restart is not a failed attempt');

  log.append({ id: 'ok', mode: 'refresh', status: 'ok', startedAt: '2026-12-13T07:00:00.000Z', finishedAt: '2026-12-13T07:05:00.000Z' });
  assert.equal(log.consecutiveFailures(), 0);
  assert.equal(log.lastAttempt().id, 'ok');
});

test('a check run does not occupy the refresh retry slot', () => {
  const dir = scratch();
  const log = createRunLog({ file: path.join(dir, 'runs.ndjson') });
  log.append({ id: 'refresh-failed', mode: 'refresh', status: 'failed', startedAt: '2026-12-13T06:00:00.000Z', finishedAt: '2026-12-13T06:00:05.000Z' });
  log.append({ id: 'check', mode: 'check', status: 'ok', startedAt: '2026-12-13T06:10:00.000Z', finishedAt: '2026-12-13T06:10:02.000Z' });
  assert.equal(log.lastAttempt().id, 'refresh-failed');
  assert.equal(log.consecutiveFailures(), 1);
});
