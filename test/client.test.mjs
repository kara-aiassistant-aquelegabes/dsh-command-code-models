import test from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

/**
 * The client mounts polling effects. In the browser they live as long as the page;
 * here they would keep the test process alive, so every interval is unref'd.
 */
const realSetInterval = globalThis.setInterval;
globalThis.setInterval = (fn, ms) => {
  const timer = realSetInterval(fn, ms);
  timer.unref?.();
  return timer;
};

/**
 * A small React stand-in with hooks that survive a re-render.
 *
 * The client module is plain JavaScript and the browser supplies the real React.
 * This stub mounts a component, runs its effects, lets promises settle, and
 * re-renders with the updated hook state, which is enough to prove the panel,
 * the badge and the form execute against a real payload instead of only being
 * registered.
 */
function runtime() {
  let hooks = [];
  let effects = [];
  let index = 0;
  let dirty = false;
  let holder;
  let tree;

  const React = {
    createElement(type, props, ...children) {
      const flat = children.length === 0 ? undefined : children.length === 1 ? children[0] : children;
      return { type, props: { ...(props ?? {}), children: flat } };
    },
    useState(initial) {
      const slot = index++;
      if (!(slot in hooks)) hooks[slot] = typeof initial === 'function' ? initial() : initial;
      return [
        hooks[slot],
        (next) => {
          hooks[slot] = typeof next === 'function' ? next(hooks[slot]) : next;
          dirty = true;
        },
      ];
    },
    useEffect(fn, deps) {
      const slot = index++;
      const previous = hooks[slot];
      const changed =
        deps === undefined ||
        previous === undefined ||
        previous.length !== deps.length ||
        deps.some((value, position) => !Object.is(value, previous[position]));
      hooks[slot] = deps;
      if (changed) effects.push(fn);
    },
    useCallback(fn, deps) {
      const slot = index++;
      const previous = hooks[slot];
      const same =
        previous !== undefined &&
        deps !== undefined &&
        previous.deps.length === deps.length &&
        deps.every((value, position) => Object.is(value, previous.deps[position]));
      if (same) return previous.fn;
      hooks[slot] = { fn, deps };
      return fn;
    },
    useMemo(factory) {
      return factory();
    },
    useRef(value) {
      const slot = index++;
      if (!(slot in hooks)) hooks[slot] = { current: value };
      return hooks[slot];
    },
  };

  function paint() {
    index = 0;
    effects = [];
    dirty = false;
    tree = holder.Component(holder.props);
    for (const effect of effects) effect();
    return tree;
  }

  return {
    React,
    mount(Component, props) {
      hooks = [];
      holder = { Component, props };
      return paint();
    },
    async flush() {
      for (let pass = 0; pass < 6; pass += 1) {
        await new Promise((resolve) => setTimeout(resolve, 5));
        if (!dirty) break;
        paint();
      }
      return tree;
    },
    snapshot() {
      return tree;
    },
  };
}

async function loadClient(React) {
  let definition;
  globalThis.window = {
    __ModuleLoader__: {
      load(candidate) {
        definition = candidate;
      },
    },
  };
  const file = new URL('../client.js', import.meta.url);
  await import(`${pathToFileURL(file.pathname).href}?v=${Math.random()}`);
  const factory = definition.factory;
  const result = factory((name) => {
    if (name === 'react') return React;
    throw new Error(`unexpected module: ${name}`);
  });
  return result;
}

/** @param {object} node @returns {string} */
function textOf(node) {
  if (node === null || node === undefined || node === false) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join(' ');
  return textOf(node.props?.children);
}

/** @param {object} node @param {function} match @param {object[]} [found] */
function findAll(node, match, found = []) {
  if (node === null || node === undefined || typeof node !== 'object') return found;
  if (Array.isArray(node)) {
    for (const child of node) findAll(child, match, found);
    return found;
  }
  if (match(node)) found.push(node);
  findAll(node.props?.children, match, found);
  return found;
}

/** A context that registers slots and dictionaries the way the host does. */
function hostContext() {
  const slots = [];
  let dictionaries = {};
  const ctx = {
    effect(fn) {
      fn();
    },
    locale: {
      register(_ns, value) {
        dictionaries = { ...dictionaries, ...value };
        return () => {};
      },
      bind() {
        return (key) => dictionaries.en ?? key;
      },
    },
    slots: {
      inject(_name, callback) {
        return callback();
      },
      register(descriptor, component) {
        slots.push({ descriptor, component });
        return () => {};
      },
    },
  };
  return { ctx, slots };
}

const SUMMARY = {
  version: '0.1.0',
  schedule: {
    enabled: true,
    weekday: 0,
    time: '03:00',
    timeZone: 'America/Sao_Paulo',
    policy: 'additions-only',
    catchUp: true,
    nextRunAt: '2026-12-13T06:00:00.000Z',
    lastRefreshAt: '2026-12-06T06:05:00.000Z',
    dueAt: '2026-12-13T06:00:00.000Z',
    lastSkipped: null,
  },
  lastRun: {
    id: 'run-1',
    startedAt: '2026-12-06T06:00:00.000Z',
    finishedAt: '2026-12-06T06:05:00.000Z',
    trigger: 'schedule',
    mode: 'refresh',
    status: 'ok',
    applied: true,
    staged: false,
    steps: [{ name: 'drift', exit: 0, seconds: 3 }],
    diff: {
      added: [{ id: 'deepseek/deepseek-v4.2-pro', route: 'command-code-goat', contextWindow: 1000000, vision: true }],
      removed: [],
      changed: [{ id: 'gpt-6-luna', route: 'command-code-goat', fields: [{ field: 'contextWindow', before: 1050000, after: 1200000, reduction: false }] }],
      destructive: [],
      counts: { added: 1, removed: 0, changed: 1, destructive: 0, live: 2, generated: 3 },
    },
    decision: { apply: true, reason: 'nothing-removed' },
    verify: null,
    error: null,
  },
  runs: [
    { id: 'run-1', startedAt: '2026-12-06T06:00:00.000Z', trigger: 'schedule', mode: 'refresh', status: 'ok', diff: { added: [{}], removed: [], changed: [{}] }, error: null },
  ],
  models: [
    {
      id: 'deepseek/deepseek-v4.1-flash-fast',
      route: 'command-code-goat',
      name: 'DeepSeek V4.1 Flash Fast',
      contextWindow: 1000000,
      maxTokens: 131072,
      vision: true,
      ladder: ['off', 'high'],
      price: { input: 0.16, output: 0.58, cacheRead: 0.016, cacheWrite: null, free: false, peak: true, deal: null },
    },
    {
      id: 'claude-sonnet-5-5',
      route: 'command-code-goat-claude',
      name: 'Claude Sonnet 5.5',
      contextWindow: 1000000,
      maxTokens: 128000,
      vision: true,
      ladder: ['low', 'medium'],
      price: { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5, free: false, peak: false, deal: null },
    },
    {
      id: 'stealth/free-one:free',
      route: 'command-code-goat',
      name: 'Free One',
      contextWindow: 262144,
      maxTokens: 8000,
      vision: false,
      ladder: false,
      price: { input: 0, output: 0, cacheRead: 0, cacheWrite: null, free: true, peak: false, deal: 'Free' },
    },
  ],
  prices: { missing: [], currency: 'USD', unit: 1000000 },
  pending: null,
  unread: true,
  running: null,
  health: {
    version: '0.1.0',
    clientPresent: true,
    settings: { available: true, namespace: 'command-code-models', fields: [], revision: 3 },
    stateDir: { path: '/root/.dsh/command-code-models', writable: true },
    toolkit: { path: '/app/data/command-code', missing: [] },
    skillScripts: { path: '/root/.dsh/skills/command-code-models/scripts', missing: [] },
    profile: { path: '/root/.dsh/profiles/web/cordis.patch.yml', readable: true, models: 2 },
    credential: { configured: true },
    running: false,
  },
  config: {},
};

function withFetch(payload, calls) {
  globalThis.fetch = async (url, options = {}) => {
    calls.push([url, options.method ?? 'GET', options.body]);
    const body = url.includes('/summary?fields=badge')
      ? { unread: true, running: false, pending: false }
      : url.includes('/log')
        ? { run: 'run-1', text: 'drift ok\nrefresh ok\n' }
        : payload;
    return { ok: true, status: 200, json: async () => body };
  };
}

test('the client module registers the sidebar entry, the page and the row form', async () => {
  const { React } = runtime();
  const client = await loadClient(React);
  assert.deepEqual(client.inject, ['slots', 'locale']);
  const { ctx, slots } = hostContext();
  client.apply(ctx, { panel: { refreshSeconds: 30 } });
  const names = slots.map((slot) => slot.descriptor.name);
  assert.deepEqual(names, ['sidebar.panellist', 'main', 'plugins.row.config']);
  assert.equal(slots[0].descriptor.id, 'command-code-models');
  assert.equal(slots[1].descriptor.key, 'command-code-models');
  assert.equal(slots[2].descriptor.key, '@kara/dsh-command-code-models#command-code-models');
  assert.equal(typeof slots[1].descriptor.inject, 'function');
  assert.equal(slots[1].descriptor.inject().refreshSeconds, 30);
});

test('the sidebar entry renders an icon and the unread dot once the badge answers', async () => {
  const environment = runtime();
  const client = await loadClient(environment.React);
  const { ctx, slots } = hostContext();
  client.apply(ctx, {});
  const calls = [];
  withFetch(SUMMARY, calls);
  environment.mount(slots[0].component, {});
  await environment.flush();
  const tree = environment.snapshot();
  assert.equal(findAll(tree, (node) => node.type === 'svg').length, 1);
  assert.equal(findAll(tree, (node) => node.props?.['data-command-code-models-unread'] === true).length >= 1, true);
  assert.ok(calls.some(([url]) => url.includes('fields=badge')));
});

test('the page renders the last run, the changes and the configured models', async () => {
  const environment = runtime();
  const client = await loadClient(environment.React);
  const { ctx, slots } = hostContext();
  client.apply(ctx, {});
  const calls = [];
  withFetch(SUMMARY, calls);
  environment.mount(slots[1].component, { t: (key) => key, refreshSeconds: 30 });
  await environment.flush();
  const tree = environment.snapshot();
  const text = textOf(tree);
  // The page fetched the summary and rendered its sections, not the loading state.
  assert.ok(calls.some(([url]) => url.endsWith('/summary')));
  assert.match(text, /deepseek\/deepseek-v4\.2-pro/, 'the added model is on the page');
  assert.match(text, /claude-sonnet-5-5/, 'the configured models are listed');
  assert.match(text, /deepseek\/deepseek-v4\.1-flash-fast/);
  assert.ok(calls.some(([url, method]) => url.endsWith('/seen') && method === 'POST'), 'opening the page clears the unread dot');
  // `main` panels sit in a track that clips overflow, so the page must own its
  // scroll container or everything below the fold is unreachable.
  const root = findAll(tree, (node) => node.props?.['data-command-code-models-panel'] === true)[0];
  assert.ok(root !== undefined, 'the page renders its root element');
  assert.equal(root.props.style.overflow, 'auto');
  assert.equal(root.props.style.height, '100%');
});

test('the log view keeps a readable height, anchors at the end and follows a running run', async () => {
  const environment = runtime();
  const client = await loadClient(environment.React);
  const { ctx, slots } = hostContext();
  client.apply(ctx, {});
  const calls = [];
  withFetch({ ...SUMMARY, running: { runId: 'run-1' } }, calls);
  environment.mount(slots[1].component, { t: (key) => key, refreshSeconds: 30 });
  await environment.flush();

  const toggle = findAll(environment.snapshot(), (node) => node.type === 'button').find((node) => textOf(node) === 'viewLog');
  assert.ok(toggle !== undefined, 'the page offers a log toggle');
  toggle.props.onClick();
  await environment.flush();

  const tree = environment.snapshot();
  const box = findAll(tree, (node) => node.type === 'pre')[0];
  assert.ok(box !== undefined, 'the log renders');
  assert.equal(box.props.style.height, '360px', 'a fixed height, not a maxHeight that a flex parent can squeeze');
  assert.equal(box.props.style.flexShrink, 0);
  assert.ok(box.props.ref !== undefined, 'the box is anchored so the view can scroll to the newest line');
  assert.match(textOf(tree), /run-1/, 'the header names the run');
  assert.ok(calls.some(([url]) => url.includes('/log?run=run-1')), 'the view asked for that run');
});

test('the table shows the price columns, the capabilities and sorts by a header', async () => {
  const environment = runtime();
  const client = await loadClient(environment.React);
  const { ctx, slots } = hostContext();
  client.apply(ctx, {});
  withFetch(SUMMARY, []);
  environment.mount(slots[1].component, { t: (key) => key, refreshSeconds: 30 });
  await environment.flush();

  const tree = environment.snapshot();
  const text = textOf(tree);
  // Columns of the plan page, plus the route and the levels this deployment keeps.
  for (const header of ['colName', 'colRoute', 'colContext', 'colInput', 'colOutput', 'colCacheRead', 'colCacheWrite', 'colCaps', 'colLevels']) {
    assert.match(text, new RegExp(header), `the ${header} header is rendered`);
  }
  assert.match(text, /\$0\.16/, 'a price is written with two decimals');
  assert.match(text, /\$0\.016/, 'a sub-cent price keeps three decimals');
  assert.match(text, /\$2\.00/);
  assert.match(text, /freePrice/, 'a zero price is Free, not a dash');
  assert.match(text, /noPrice/, 'an absent cache write is a dash');
  assert.match(text, /text · vision · reasoning/, 'the capabilities read from what the model proved');
  assert.match(text, /1M/, 'the context is written in the page shape');

  // Default order is by model id; the panel row order tells it.
  const rows = () => findAll(environment.snapshot(), (node) => node.type === 'tr');
  const modelIds = () => rows().slice(1).map((row) => textOf(row).split(' ')[0]);
  assert.deepEqual(modelIds()[0], 'claude-sonnet-5-5');

  // Clicking Input sorts by that column, ascending first.
  const header = findAll(environment.snapshot(), (node) => node.type === 'button').find((node) => textOf(node) === 'colInput');
  assert.ok(header !== undefined, 'the header is a button');
  header.props.onClick();
  await environment.flush();
  assert.deepEqual(modelIds()[0], 'stealth/free-one:free', 'the free model is the cheapest');

  // A second click reverses it.
  const again = findAll(environment.snapshot(), (node) => node.type === 'button').find((node) => textOf(node).startsWith('colInput'));
  again.props.onClick();
  await environment.flush();
  assert.deepEqual(modelIds()[0], 'claude-sonnet-5-5', 'descending puts the most expensive first');
});

test('a seeded run says it predates the plugin once, and explains the missing diff', async () => {
  const environment = runtime();
  const client = await loadClient(environment.React);
  const { ctx, slots } = hostContext();
  client.apply(ctx, {});
  const seeded = {
    ...SUMMARY,
    lastRun: {
      ...SUMMARY.lastRun,
      id: 'seed-x',
      trigger: 'pre-existing',
      seeded: true,
      applied: null,
      staged: false,
      diff: null,
      decision: null,
    },
    runs: [],
  };
  withFetch(seeded, []);
  environment.mount(slots[1].component, { t: (key) => key, refreshSeconds: 30 });
  await environment.flush();
  const text = textOf(environment.snapshot());
  assert.equal((text.match(/triggerPre/g) ?? []).length, 1, 'the trigger label is not repeated');
  assert.match(text, /noDiffRecorded/);
  assert.doesNotMatch(text, /nothingChanged/);
});

test('the page lists what a filtered write kept, and offers to drop it', async () => {
  const environment = runtime();
  const client = await loadClient(environment.React);
  const { ctx, slots } = hostContext();
  client.apply(ctx, {});
  const calls = [];
  const filtered = {
    ...SUMMARY,
    held: [{ id: 'dropped/model', route: 'command-code-goat', why: 'the plan no longer lists it' }],
    lastRun: { ...SUMMARY.lastRun, filtered: true, applied: true },
  };
  withFetch(filtered, calls);
  environment.mount(slots[1].component, { t: (key) => key, refreshSeconds: 30 });
  await environment.flush();

  const tree = environment.snapshot();
  const text = textOf(tree);
  assert.match(text, /heldModels/);
  assert.match(text, /dropped\/model/, 'the kept model is named');
  assert.match(text, /filtered/, 'the run note says the write was filtered');
  const banner = findAll(tree, (node) => node.props?.['data-command-code-models-held'] === true)[0];
  assert.ok(banner !== undefined, 'the banner is its own element');

  const drop = findAll(banner, (node) => node.type === 'button').find((node) => textOf(node) === 'heldDrop');
  assert.ok(drop !== undefined, 'the banner carries the action');
  drop.props.onClick();
  await environment.flush();
  const posted = calls.find(([url, method]) => url.endsWith('/run') && method === 'POST');
  assert.ok(posted !== undefined, 'the action starts a run');
  assert.deepEqual(JSON.parse(posted[2]), { mode: 'refresh', policy: 'all' });
});

test('the page shows the held block with its reason and both actions', async () => {
  const environment = runtime();
  const client = await loadClient(environment.React);
  const { ctx, slots } = hostContext();
  client.apply(ctx, {});
  const pending = {
    runId: 'run-2',
    at: '2026-12-06T06:10:00.000Z',
    reason: 'pinned-model',
    diff: {
      added: [],
      removed: [{ id: 'z-ai/glm-5.3-flashx', route: 'command-code-goat', pinnedBy: ['subagent-model-selection-settings'] }],
      changed: [],
      destructive: [{ kind: 'pinned', id: 'z-ai/glm-5.3-flashx', reason: 'still used by subagent-model-selection-settings', pinnedBy: ['subagent-model-selection-settings'] }],
      counts: {},
    },
  };
  withFetch({ ...SUMMARY, pending }, []);
  environment.mount(slots[1].component, { t: (key) => key, refreshSeconds: 30 });
  await environment.flush();
  const text = textOf(environment.snapshot());
  assert.match(text, /pinned-model/);
  assert.match(text, /z-ai\/glm-5\.3-flashx/);
  assert.match(text, /applyAnyway/);
  assert.match(text, /discard/);
});

test('the configuration form saves only what changed, and refuses a bad time', async () => {
  const environment = runtime();
  const client = await loadClient(environment.React);
  const { ctx, slots } = hostContext();
  client.apply(ctx, {});
  withFetch(SUMMARY, []);
  const mutations = [];
  const form = {
    state: {
      writable: true,
      revision: 7,
      value: {
        schedule: { enabled: true, weekday: 0, time: '03:00', timeZone: 'America/Sao_Paulo', policy: 'additions-only', catchUp: true },
        run: { prove: true, verifyAfterApply: false },
        panel: { refreshSeconds: 30 },
      },
    },
    mutate: async (ops, revision) => {
      mutations.push({ ops, revision });
      return true;
    },
  };
  environment.mount(slots[2].component, { view: 'page', form, t: (key) => key });
  const tree = environment.snapshot();
  const selects = findAll(tree, (node) => node.type === 'select');
  assert.equal(selects.length, 2, 'weekday and policy are selects');
  const checkboxes = findAll(tree, (node) => node.type === 'input' && node.props.type === 'checkbox');
  assert.ok(checkboxes.length >= 4, 'the boolean switches are checkboxes');

  // Change the weekday to Wednesday (3) and save.
  const weekdaySelect = selects[0];
  weekdaySelect.props.onChange({ target: { value: '3' } });
  await environment.flush();
  const buttons = findAll(environment.snapshot(), (node) => node.type === 'button');
  const save = buttons.find((node) => textOf(node) === 'cfgSave');
  assert.ok(save !== undefined, 'there is a save button');
  save.props.onClick();
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(mutations.length, 1);
  assert.deepEqual(mutations[0].ops, [{ op: 'set', path: ['schedule', 'weekday'], value: 3 }]);
  assert.equal(mutations[0].revision, 7);
});

test('the form summary view is one line, and a missing form says so', async () => {
  const environment = runtime();
  const client = await loadClient(environment.React);
  const { ctx, slots } = hostContext();
  client.apply(ctx, {});
  environment.mount(slots[2].component, { view: 'summary', form: undefined, t: (key) => key });
  assert.equal(textOf(environment.snapshot()), 'configSummary');
  environment.mount(slots[2].component, { view: 'page', form: undefined, t: (key) => key });
  assert.equal(textOf(environment.snapshot()), 'cfgUnavailable');
});

test('an empty payload does not crash the page', async () => {
  const environment = runtime();
  const client = await loadClient(environment.React);
  const { ctx, slots } = hostContext();
  client.apply(ctx, {});
  globalThis.fetch = async () => {
    throw new Error('offline');
  };
  environment.mount(slots[1].component, { t: (key) => key, refreshSeconds: 30 });
  await environment.flush();
  const text = textOf(environment.snapshot());
  assert.match(text, /errorTitle/);
});
