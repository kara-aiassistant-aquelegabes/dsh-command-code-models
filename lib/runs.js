/**
 * Run log.
 *
 * One line per execution, appended, with a size cap so a year of weekly runs
 * cannot become a big file. The panel reads it; the scheduler asks it when the
 * last successful refresh happened; the health route asks it whether a run is
 * still alive.
 *
 * A run that started and never finished is a crash or a restart of the harness.
 * It is recorded as `interrupted` on the next mount rather than resumed: a
 * half-written catalog is not evidence.
 *
 * @module @kara/dsh-command-code-models/runs
 */

import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_CAP_BYTES = 2_000_000;
const DEFAULT_MAX_ENTRIES = 500;

/**
 * Whether a process id still exists.
 *
 * @param {number} pid
 * @returns {boolean}
 */
export function alive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error?.code === 'EPERM';
  }
}

/**
 * @param {object} options
 * @param {string} options.file - path of the NDJSON log
 * @param {string} [options.seenFile] - path of the unread marker
 * @param {number} [options.capBytes]
 * @param {number} [options.maxEntries]
 * @param {object} [options.logger]
 */
export function createRunLog({ file, seenFile, capBytes = DEFAULT_CAP_BYTES, maxEntries = DEFAULT_MAX_ENTRIES, logger }) {
  let entries;

  function load() {
    if (entries !== undefined) return entries;
    entries = [];
    try {
      const text = fs.readFileSync(file, 'utf8');
      for (const line of text.split('\n')) {
        if (line.trim().length === 0) continue;
        try {
          const parsed = JSON.parse(line);
          if (parsed !== null && typeof parsed === 'object') entries.push(parsed);
        } catch {
          /* a torn line from a crash mid-append is dropped */
        }
      }
    } catch (error) {
      if (error?.code !== 'ENOENT') logger?.warn?.(`run log unreadable at ${file}: ${error?.message ?? error}`);
    }
    return entries;
  }

  /** Trim by entry count and by bytes, oldest first. */
  function trim() {
    const list = load();
    if (list.length > maxEntries) list.splice(0, list.length - maxEntries);
    let total = list.reduce((sum, entry) => sum + JSON.stringify(entry).length + 1, 0);
    while (list.length > 1 && total > capBytes) {
      total -= JSON.stringify(list.shift()).length + 1;
    }
    return list;
  }

  function save() {
    const list = trim();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const body = list.map((entry) => JSON.stringify(entry)).join('\n');
    const temporary = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(temporary, body.length === 0 ? '' : `${body}\n`);
    fs.renameSync(temporary, file);
    return list;
  }

  function append(entry) {
    const list = load();
    list.push(entry);
    save();
    return entry;
  }

  function update(id, patch) {
    const list = load();
    const index = list.findIndex((entry) => entry.id === id);
    if (index === -1) return undefined;
    list[index] = { ...list[index], ...patch };
    save();
    return list[index];
  }

  function newest(predicate) {
    const list = load();
    for (let index = list.length - 1; index >= 0; index -= 1) {
      if (predicate(list[index])) return list[index];
    }
    return undefined;
  }

  /**
   * Mark every unfinished run whose process is gone as interrupted.
   *
   * @returns {object[]} the entries that changed
   */
  function markInterrupted() {
    const changed = [];
    for (const entry of load()) {
      if (entry.finishedAt !== undefined) continue;
      if (alive(entry.pid)) continue;
      entry.finishedAt = entry.startedAt;
      entry.status = 'interrupted';
      entry.error = entry.error ?? 'the harness stopped before the run finished';
      changed.push(entry);
    }
    if (changed.length > 0) save();
    return changed;
  }

  function seenId() {
    if (seenFile === undefined) return undefined;
    try {
      const parsed = JSON.parse(fs.readFileSync(seenFile, 'utf8'));
      return typeof parsed?.lastSeenRunId === 'string' ? parsed.lastSeenRunId : undefined;
    } catch {
      return undefined;
    }
  }

  function markSeen(id) {
    if (seenFile === undefined) return;
    fs.mkdirSync(path.dirname(seenFile), { recursive: true });
    fs.writeFileSync(seenFile, JSON.stringify({ lastSeenRunId: id ?? null, at: new Date().toISOString() }));
  }

  return {
    file,
    load,
    reload() {
      entries = undefined;
      return load();
    },
    all: () => load(),
    append,
    update,
    save,
    last: () => newest(() => true),
    lastRefreshAt: () => {
      const entry = newest((item) => item.mode === 'refresh' && item.status === 'ok');
      return entry === undefined ? undefined : entry.finishedAt ?? entry.startedAt;
    },
    /**
     * The newest refresh run, whatever its status.
     *
     * The scheduler needs it to space out retries: the due window stays open
     * until a refresh succeeds, so without the last attempt a failing run would
     * be started again on every tick.
     */
    lastAttempt: () => newest((item) => item.mode === 'refresh' && item.finishedAt !== undefined),
    /**
     * Failed refresh runs since the last successful one.
     *
     * An interrupted entry is a harness restart, not a failure of the pipeline,
     * so it is skipped instead of counted or treated as a clean slate.
     */
    consecutiveFailures: () => {
      const list = load();
      let count = 0;
      for (let index = list.length - 1; index >= 0; index -= 1) {
        const item = list[index];
        if (item.mode !== 'refresh' || item.finishedAt === undefined) continue;
        if (item.status === 'ok') break;
        if (item.status === 'failed') count += 1;
      }
      return count;
    },
    lastOk: () => newest((item) => item.status === 'ok'),
    running: () => newest((item) => item.finishedAt === undefined),
    markInterrupted,
    seenId,
    markSeen,
    read({ limit = 20, offset = 0 } = {}) {
      const list = load();
      const end = Math.max(0, list.length - offset);
      const start = Math.max(0, end - limit);
      return { total: list.length, entries: list.slice(start, end).reverse() };
    },
  };
}

/**
 * A first entry built from the artifacts a run before this plugin left behind,
 * so the panel starts with a date instead of "never".
 *
 * @param {object} input
 * @param {string} input.dataDir - the toolkit's data/
 * @param {string} [input.reportFile] - report.md, used when summary.json is missing
 * @returns {object | null}
 */
export function seedFromToolkit({ dataDir, reportFile }) {
  const stamp = (file) => {
    try {
      return new Date(fs.statSync(file).mtimeMs).toISOString();
    } catch {
      return undefined;
    }
  };
  let generatedAt;
  let counts;
  try {
    const summary = JSON.parse(fs.readFileSync(path.join(dataDir, 'summary.json'), 'utf8'));
    generatedAt = typeof summary.generatedAt === 'string' ? summary.generatedAt : undefined;
    counts = {
      routes: summary.routes ?? {},
      withVision: summary.withVision ?? null,
      withReasoning: summary.withReasoning ?? null,
      excluded: Array.isArray(summary.excluded) ? summary.excluded.length : null,
    };
  } catch {
    /* fall through to the report and the block */
  }
  generatedAt = generatedAt ?? stamp(path.join(dataDir, 'bloco.yaml')) ?? (reportFile === undefined ? undefined : stamp(reportFile));
  if (generatedAt === undefined) return null;
  return {
    id: `seed-${generatedAt}`,
    startedAt: generatedAt,
    finishedAt: generatedAt,
    trigger: 'pre-existing',
    mode: 'refresh',
    status: 'ok',
    seeded: true,
    steps: [],
    diff: null,
    applied: null,
    counts,
    error: null,
  };
}
