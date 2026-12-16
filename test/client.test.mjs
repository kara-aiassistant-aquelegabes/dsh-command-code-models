import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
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

if (globalThis.document === undefined) {
  globalThis.document = {
    addEventListener() {},
    removeEventListener() {},
    querySelector() {
      return null;
    },
  };
}

/**
 * A small React stand-in with hooks per component instance.
 *
 * The client module is plain JavaScript and the browser supplies the real React.
 * This stub mounts a component, expands nested function components (including the
 * native atoms and the local adapted components), runs effects, lets promises
 * settle, and re-renders with updated hook state. That is enough to prove the
 * panel, the badge, the log viewer and the settings page execute against real
 * payloads instead of only being registered.
 */
function runtime() {
  let holder;
  let tree;
  let dirty = false;
  let frames = new Map();
  let currentFrame;
  let hookIndex = 0;
  let pathStack = [];
  let renderCounters = new Map();
  let pendingEffects = [];

  function nextPath(type, key) {
    const parent = pathStack.length === 0 ? 'root' : pathStack[pathStack.length - 1];
    const name = typeof type === 'string' ? type : type.name || 'anonymous';
    const suffix = key === undefined ? '' : `#${String(key)}`;
    const base = `${parent}/${name}${suffix}`;
    const count = renderCounters.get(base) ?? 0;
    renderCounters.set(base, count + 1);
    return `${base}[${count}]`;
  }

  function renderComponent(type, props) {
    const path = nextPath(type, props?.key);
    let frame = frames.get(path);
    if (frame === undefined) {
      frame = { path, hooks: [], cleanups: new Map() };
      frames.set(path, frame);
    }
    const previousFrame = currentFrame;
    const previousIndex = hookIndex;
    currentFrame = frame;
    hookIndex = 0;
    let output;
    try {
      output = type(props);
    } finally {
      currentFrame = previousFrame;
      hookIndex = previousIndex;
    }
    pathStack.push(path);
    try {
      return renderNode(output);
    } finally {
      pathStack.pop();
    }
  }

  function renderNode(node) {
    if (node === null || node === undefined || typeof node !== 'object') return node;
    if (Array.isArray(node)) return node.map(renderNode);
    if (typeof node.type === 'function') return renderComponent(node.type, node.props ?? {});
    if (node.props !== undefined && 'children' in node.props) {
      const rendered = { ...node, props: { ...node.props, children: renderNode(node.props.children) } };
      if (rendered.props.ref !== null && typeof rendered.props.ref === 'object' && 'current' in rendered.props.ref) {
        rendered.props.ref.current = { scrollTop: 0, scrollHeight: 1000, focus() {} };
      }
      return rendered;
    }
    return node;
  }

  function paint() {
    dirty = false;
    renderCounters = new Map();
    pendingEffects = [];
    pathStack = [];
    currentFrame = undefined;
    hookIndex = 0;
    tree = renderNode({ type: holder.Component, props: holder.props ?? {} });
    const effects = pendingEffects;
    pendingEffects = [];
    for (const effect of effects) {
      const previousCleanup = effect.frame.cleanups.get(effect.slot);
      if (typeof previousCleanup === 'function') {
        try {
          previousCleanup();
        } catch {
          // A cleanup from a stale render must not break the next paint.
        }
      }
      const cleanup = effect.fn();
      effect.frame.cleanups.set(effect.slot, cleanup);
    }
    return tree;
  }

  function useState(initial) {
    const frame = currentFrame;
    const slot = hookIndex++;
    if (!(slot in frame.hooks)) frame.hooks[slot] = typeof initial === 'function' ? initial() : initial;
    return [
      frame.hooks[slot],
      (next) => {
        const value = typeof next === 'function' ? next(frame.hooks[slot]) : next;
        if (!Object.is(value, frame.hooks[slot])) {
          frame.hooks[slot] = value;
          dirty = true;
        }
      },
    ];
  }

  function useEffect(fn, deps) {
    const frame = currentFrame;
    const slot = hookIndex++;
    const previous = frame.hooks[slot];
    const changed =
      deps === undefined ||
      previous === undefined ||
      previous.length !== deps.length ||
      deps.some((value, position) => !Object.is(value, previous[position]));
    frame.hooks[slot] = deps;
    if (changed) pendingEffects.push({ frame, slot, fn });
  }

  function useCallback(fn, deps) {
    const frame = currentFrame;
    const slot = hookIndex++;
    const previous = frame.hooks[slot];
    const same =
      previous !== undefined &&
      deps !== undefined &&
      previous.deps.length === deps.length &&
      deps.every((value, position) => Object.is(value, previous.deps[position]));
    if (same) return previous.fn;
    frame.hooks[slot] = { fn, deps };
    return fn;
  }

  function useMemo(factory) {
    hookIndex += 1;
    return factory();
  }

  function useRef(value) {
    const frame = currentFrame;
    const slot = hookIndex++;
    if (!(slot in frame.hooks)) frame.hooks[slot] = { current: value };
    return frame.hooks[slot];
  }

  const React = {
    createElement(type, props, ...children) {
      const flat = children.length === 0 ? undefined : children.length === 1 ? children[0] : children;
      return { type, props: { ...(props ?? {}), children: flat } };
    },
    useState,
    useEffect,
    useCallback,
    useMemo,
    useRef,
  };

  return {
    React,
    mount(Component, props) {
      frames = new Map();
      tree = undefined;
      holder = { Component, props };
      return paint();
    },
    async flush() {
      for (let pass = 0; pass < 12; pass += 1) {
        await new Promise((resolve) => setTimeout(resolve, 5));
        if (!dirty) break;
        paint();
      }
      return tree;
    },
    paint,
    snapshot() {
      return tree;
    },
  };
}

/** Stand-in for the shared native atoms, expanded by the runtime above. */
function primitiveStubs(React) {
  const h = React.createElement;
  function SegmentedTabs({ items, value, onChange, label, size }) {
    return h(
      'div',
      { role: 'tablist', 'aria-label': label, 'data-size': size },
      items.map((item) =>
        h(
          'button',
          {
            key: item.value,
            type: 'button',
            role: 'tab',
            id: item.id,
            'aria-selected': item.value === value,
            'aria-controls': item.panelId,
            onClick: () => onChange(item.value),
          },
          item.label,
        ),
      ),
    );
  }
  function Switch({ checked, onChange, label, disabled, title }) {
    return h('button', {
      type: 'button',
      role: 'switch',
      'aria-checked': checked,
      'aria-label': label,
      title,
      disabled,
      onClick: () => onChange(!checked),
    });
  }
  function Input({ icon: _icon, ...rest }) {
    return h('input', rest);
  }
  function Button({ variant: _variant, size: _size, icon, children, ...rest }) {
    return h('button', { type: 'button', ...rest }, ...(icon === undefined || icon === null ? [] : [icon]), children);
  }
  function Tooltip({ label, children }) {
    return h('span', { 'data-tooltip': label }, children);
  }
  function Menu({ open, anchor, items = [], onSelect }) {
    return h(
      'div',
      { 'data-menu': open ? 'open' : 'closed' },
      anchor,
      open
        ? h(
            'div',
            { role: 'menu' },
            items.map((item) =>
              h(
                'button',
                {
                  key: item.id,
                  type: 'button',
                  role: 'menuitem',
                  disabled: item.disabled,
                  onClick: () => onSelect?.(item.id),
                },
                item.label,
              ),
            ),
          )
        : null,
    );
  }
  function IconSettingsOutlineRegular(props) {
    return h('svg', { ...props, 'data-icon': 'settings-outline' });
  }
  return { SegmentedTabs, Switch, Input, Button, Tooltip, Menu, IconSettingsOutlineRegular };
}

async function loadClient(React) {
  const primitives = primitiveStubs(React);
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
  const client = definition.factory((name) => {
    if (name === 'react') return React;
    if (name === '@deepseek-ai/dsh-client-ui-primitives/client') return primitives;
    throw new Error(`unexpected module: ${name}`);
  });
  return { client, primitives };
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

/** A context that registers slots, services and dictionaries the way the host does. */
function hostContext(options = {}) {
  const services = options.services ?? {};
  const activeLocale = options.locale ?? 'en';
  const slots = [];
  let dictionaries = {};
  const ctx = {
    effect(fn) {
      fn();
    },
    get(name) {
      return services[name];
    },
    locale: {
      register(_ns, value) {
        dictionaries = value;
        return () => {};
      },
      bind() {
        return (key) => dictionaries[activeLocale]?.[key] ?? key;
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
  return { ctx, slots, dictionaries: () => dictionaries };
}

function fakeConfigForm(initial) {
  let snapshot = initial;
  const listeners = [];
  const mutations = [];
  let subscriptions = 0;
  return {
    form: {
      getSnapshot() {
        return snapshot;
      },
      subscribe(listener) {
        subscriptions += 1;
        listeners.push(listener);
        return () => {
          const index = listeners.indexOf(listener);
          if (index >= 0) listeners.splice(index, 1);
        };
      },
      async mutate(ops, revision) {
        mutations.push({ ops, revision });
        return true;
      },
    },
    mutations,
    subscriptionCount: () => subscriptions,
    update(next) {
      snapshot = next;
      for (const listener of [...listeners]) listener();
    },
  };
}

const CONFIG_VALUE = {
  schedule: {
    enabled: true,
    weekday: 0,
    time: '03:00',
    timeZone: 'America/Sao_Paulo',
    policy: 'additions-only',
    catchUp: true,
    retryMinutes: 60,
    maxRetries: 3,
  },
  run: { prove: true, verifyAfterApply: false },
  panel: { refreshSeconds: 30 },
  paths: { profile: 'web,headless' },
};

function readySnapshot(revision = 7, value = CONFIG_VALUE, writable = true) {
  return { status: 'ready', value, base: undefined, user: undefined, revision, writable };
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

test('the client module registers the sidebar entry, the page and the bundle config page', async () => {
  const { React } = runtime();
  const { client } = await loadClient(React);
  assert.deepEqual(client.inject, ['slots', 'locale']);
  const { ctx, slots } = hostContext();
  client.apply(ctx, { panel: { refreshSeconds: 30 } });
  const names = slots.map((slot) => slot.descriptor.name);
  assert.deepEqual(names, ['sidebar.panellist', 'main', 'plugins.bundle.config']);
  assert.equal(slots[0].descriptor.id, 'command-code-models');
  assert.equal(slots[1].descriptor.key, 'command-code-models');
  assert.equal(slots[2].descriptor.key, '@kara/dsh-command-code-models');
  assert.equal(typeof slots[1].descriptor.inject, 'function');
  const injected = slots[1].descriptor.inject();
  assert.equal(injected.refreshSeconds, 30);
  assert.equal(typeof injected.openSettings, 'function');
});

test('the sidebar entry renders an icon and the unread dot once the badge answers', async () => {
  const environment = runtime();
  const { client } = await loadClient(environment.React);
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
  const { client } = await loadClient(environment.React);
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
  assert.match(text, /contextLabel/, 'the added-model context label comes from the dictionary');
  assert.ok(calls.some(([url, method]) => url.endsWith('/seen') && method === 'POST'), 'opening the page clears the unread dot');
  // `main` panels sit in a track that clips overflow, so the page must own its
  // scroll container or everything below the fold is unreachable.
  const root = findAll(tree, (node) => node.props?.['data-command-code-models-panel'] === true)[0];
  assert.ok(root !== undefined, 'the page renders its root element');
  assert.equal(root.props.style.overflow, 'auto');
  assert.equal(root.props.style.height, '100%');
});

test('the log view uses the resizable log viewer with vertical resize and follows the run', async () => {
  const environment = runtime();
  const { client } = await loadClient(environment.React);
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
  assert.equal(findAll(tree, (node) => node.type === 'pre').length, 0, 'no fixed pre log viewer');
  const viewer = findAll(tree, (node) => node.props?.['data-resizable-log'] === true)[0];
  assert.ok(viewer !== undefined, 'the resizable log renders');
  const box = findAll(viewer, (node) => node.type === 'textarea')[0];
  assert.ok(box !== undefined, 'the log textarea renders');
  assert.equal(box.props.readOnly, true);
  assert.equal(box.props.style.resize, 'vertical', 'vertical resize handle');
  assert.equal(box.props.style.overflow, 'auto');
  assert.match(box.props['aria-label'], /logTitle run-1/, 'the accessible name names the run');
  assert.equal(typeof box.props.ref?.current, 'object', 'the textarea ref is exposed for auto-follow');
  assert.equal(box.props.ref.current.scrollTop, box.props.ref.current.scrollHeight, 'the view anchors at the newest line');
  assert.match(box.props.value, /drift ok/);
  assert.match(textOf(tree), /run-1/, 'the header names the run');
  assert.ok(calls.some(([url]) => url.includes('/log?run=run-1')), 'the view asked for that run');

  const grow = findAll(viewer, (node) => node.type === 'button' && node.props['aria-label'] === 'logGrow')[0];
  const shrink = findAll(viewer, (node) => node.type === 'button' && node.props['aria-label'] === 'logShrink')[0];
  assert.ok(grow !== undefined, 'a localized taller action exists');
  assert.ok(shrink !== undefined, 'a localized shorter action exists');
  grow.props.onClick();
  await environment.flush();
  const resized = findAll(environment.snapshot(), (node) => node.type === 'textarea')[0];
  assert.equal(resized.props.style.height, 400, 'the taller action changes the height');
});

test('the table shows localized capabilities, price columns and sorts by a header', async () => {
  const environment = runtime();
  const { client } = await loadClient(environment.React);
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
  assert.match(text, /capText · capVision · capReasoning/, 'the capabilities come from the dictionary');
  assert.doesNotMatch(text, /\btext · vision · reasoning\b/, 'no raw English capability list');
  assert.match(text, /modeRefresh/, 'the run mode comes from the dictionary');
  assert.match(text, /statusOk/, 'the run status comes from the dictionary');
  assert.match(text, /1M/, 'the context is written in the page shape');

  // Default order is by model id; the panel row order tells it.
  const rows = () => findAll(environment.snapshot(), (node) => node.type === 'tr').filter((row) => findAll(row, (node) => node.type === 'td').length > 0);
  const modelIds = () => rows().map((row) => textOf(row).split(' ')[0]);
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

test('the page has a gear shortcut as the last header control and reports when settings cannot open', async () => {
  const environment = runtime();
  const { client } = await loadClient(environment.React);
  const { ctx, slots } = hostContext();
  client.apply(ctx, {});
  const calls = [];
  withFetch(SUMMARY, calls);
  environment.mount(slots[1].component, { t: (key) => key, refreshSeconds: 30, openSettings: () => false });
  await environment.flush();

  const tree = environment.snapshot();
  const header = findAll(tree, (node) => node.type === 'header')[0];
  assert.ok(header !== undefined, 'the page renders a header');
  const headerButtons = findAll(header, (node) => node.type === 'button');
  const gear = headerButtons[headerButtons.length - 1];
  assert.equal(gear.props['data-plugin-settings-shortcut'], true, 'the gear is the last header control');
  assert.equal(gear.props['aria-label'], 'openSettings', 'the gear has a localized accessible name');
  assert.equal(findAll(gear, (node) => node.props?.['data-icon'] === 'settings-outline').length, 1, 'the gear uses IconSettingsOutlineRegular');
  const tooltip = findAll(header, (node) => node.props?.['data-tooltip'] === 'openSettings');
  assert.equal(tooltip.length, 1, 'the gear is wrapped in a localized tooltip');

  gear.props.onClick();
  await environment.flush();
  const after = environment.snapshot();
  assert.match(textOf(after), /settingsUnavailable/, 'a failed navigation shows the localized message');
  assert.equal(findAll(after, (node) => node.props?.role === 'alert').length, 1);
});

test('the main slot inject routes the gear through openPluginSettings and returns false when navigation is missing', async () => {
  const opened = [];
  const first = runtime();
  const firstLoaded = await loadClient(first.React);
  const available = hostContext({
    services: {
      pluginNavigation: {
        openBundle(name) {
          opened.push(name);
          return true;
        },
      },
    },
  });
  firstLoaded.client.apply(available.ctx, {});
  const injection = available.slots[1].descriptor.inject();
  assert.equal(injection.openSettings(), true);
  assert.deepEqual(opened, ['@kara/dsh-command-code-models']);

  const second = runtime();
  const secondLoaded = await loadClient(second.React);
  const missing = hostContext();
  secondLoaded.client.apply(missing.ctx, {});
  assert.equal(missing.slots[1].descriptor.inject().openSettings(), false);
});

test('a seeded run says it predates the plugin once, and explains the missing diff', async () => {
  const environment = runtime();
  const { client } = await loadClient(environment.React);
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
  const { client } = await loadClient(environment.React);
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
  const { client } = await loadClient(environment.React);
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

test('the page maps route errors to localized keys instead of raw host details', async () => {
  const environment = runtime();
  const { client } = await loadClient(environment.React);
  const { ctx, slots } = hostContext();
  client.apply(ctx, {});
  globalThis.fetch = async () => ({
    ok: false,
    status: 403,
    json: async () => ({ error: { code: 'forbidden', message: 'untrusted origin' } }),
  });
  environment.mount(slots[1].component, { t: (key) => key, refreshSeconds: 30 });
  await environment.flush();
  const text = textOf(environment.snapshot());
  assert.match(text, /errorTitle/);
  assert.match(text, /routeErrorForbidden/);
  assert.doesNotMatch(text, /untrusted origin/);
});

test('the bundle settings page subscribes to configForms, splits fields into tabs and saves drafts', async () => {
  const environment = runtime();
  const { client } = await loadClient(environment.React);
  const fake = fakeConfigForm({ status: 'loading', value: undefined, base: undefined, user: undefined, revision: undefined, writable: false });
  const { ctx, slots } = hostContext({
    services: {
      configForms: {
        get(namespace) {
          assert.equal(namespace, 'command-code-models', 'gets the command-code-models namespace form');
          return fake.form;
        },
      },
    },
  });
  client.apply(ctx, {});
  environment.mount(slots[2].component, { view: 'page', t: (key) => key });

  let tree = environment.snapshot();
  assert.equal(fake.subscriptionCount(), 1, 'the page subscribes to the namespace form');
  let root = findAll(tree, (node) => node.props?.['data-plugin-settings'] === true)[0];
  assert.ok(root !== undefined, 'loading state is marked with data-plugin-settings');
  assert.equal(root.props['data-config-status'], 'loading');
  assert.match(textOf(tree), /cfgLoading/);

  fake.update(readySnapshot());
  await environment.flush();
  tree = environment.snapshot();
  root = findAll(tree, (node) => node.props?.['data-plugin-settings'] === true)[0];
  assert.ok(root !== undefined, 'ready state is marked with data-plugin-settings');
  assert.equal(root.props['data-config-status'], 'ready');

  const tablist = findAll(tree, (node) => node.props?.role === 'tablist')[0];
  assert.ok(tablist !== undefined, 'the categories use the native tab list');
  assert.equal(tablist.props['aria-label'], 'settingsCategories');
  const tabs = findAll(tablist, (node) => node.props?.role === 'tab');
  assert.deepEqual(tabs.map((tab) => tab.props.id), ['command-code-models-tab-schedule', 'command-code-models-tab-run', 'command-code-models-tab-system']);
  assert.deepEqual(tabs.map((tab) => tab.props['aria-controls']), ['command-code-models-panel-schedule', 'command-code-models-panel-run', 'command-code-models-panel-system']);
  assert.deepEqual(tabs.map((tab) => tab.props['aria-selected']), [true, false, false]);
  assert.equal(tabs[0].props.id, 'command-code-models-tab-schedule');
  let panel = findAll(tree, (node) => node.props?.role === 'tabpanel')[0];
  assert.ok(panel !== undefined, 'the selected panel has the tabpanel role');
  assert.equal(panel.props.id, 'command-code-models-panel-schedule');
  assert.equal(panel.props['aria-labelledby'], 'command-code-models-tab-schedule');

  // Schedule fields: native Switch, SearchableSelect and Input; no raw controls.
  assert.equal(findAll(tree, (node) => node.type === 'select').length, 0, 'no native select');
  assert.equal(findAll(tree, (node) => node.type === 'input' && node.props.type === 'checkbox').length, 0, 'no checkbox');
  const switches = findAll(panel, (node) => node.props?.role === 'switch');
  assert.deepEqual(switches.map((control) => control.props['aria-label']), ['cfgEnabled', 'cfgCatchUp']);
  assert.equal(switches[0].props['aria-checked'], true);
  const selectTriggers = findAll(panel, (node) => node.type === 'button' && node.props?.['aria-haspopup'] === 'menu');
  assert.deepEqual(selectTriggers.map((trigger) => trigger.props['aria-label']), ['cfgWeekday', 'cfgPolicy']);
  assert.equal(findAll(panel, (node) => node.props?.['data-searchable-select'] === true).length, 2);
  const timeInput = findAll(panel, (node) => node.type === 'input' && node.props['aria-label'] === 'cfgTime')[0];
  assert.equal(timeInput.props.type, 'time');
  assert.equal(timeInput.props.value, '03:00');
  const zoneInput = findAll(panel, (node) => node.type === 'input' && node.props['aria-label'] === 'cfgTimeZone')[0];
  assert.equal(zoneInput.props.type, 'text');
  assert.equal(zoneInput.props.value, 'America/Sao_Paulo');
  assert.equal(zoneInput.props.list, undefined, 'the time zone field is free text, no datalist');
  assert.equal(findAll(tree, (node) => node.type === 'datalist').length, 0);
  const zoneField = findAll(panel, (node) => node.props?.['data-field'] === 'schedule.timeZone')[0];
  assert.match(textOf(zoneField), /cfgTimeZone/);
  assert.match(textOf(zoneField), /hintTimeZone/, 'the helper text is localized');

  // Draft edits survive switching tabs, and each tab renders its own fields.
  zoneInput.props.onChange({ target: { value: 'Europe/London' } });
  await environment.flush();
  const runTab = findAll(environment.snapshot(), (node) => node.props?.role === 'tab').find((tab) => tab.props.id === 'command-code-models-tab-run');
  runTab.props.onClick();
  await environment.flush();
  tree = environment.snapshot();
  panel = findAll(tree, (node) => node.props?.role === 'tabpanel')[0];
  assert.equal(panel.props.id, 'command-code-models-panel-run');
  assert.equal(panel.props['aria-labelledby'], 'command-code-models-tab-run');
  const runSwitches = findAll(panel, (node) => node.props?.role === 'switch');
  assert.deepEqual(runSwitches.map((control) => control.props['aria-label']), ['cfgProve', 'cfgVerify']);

  const systemTab = findAll(tree, (node) => node.props?.role === 'tab').find((tab) => tab.props.id === 'command-code-models-tab-system');
  systemTab.props.onClick();
  await environment.flush();
  tree = environment.snapshot();
  panel = findAll(tree, (node) => node.props?.role === 'tabpanel')[0];
  assert.equal(panel.props.id, 'command-code-models-panel-system');
  assert.equal(findAll(panel, (node) => node.type === 'input' && node.props['aria-label'] === 'cfgRefresh').length, 1);
  assert.equal(findAll(panel, (node) => node.type === 'input' && node.props['aria-label'] === 'cfgProfiles').length, 1);

  const scheduleTab = findAll(tree, (node) => node.props?.role === 'tab').find((tab) => tab.props.id === 'command-code-models-tab-schedule');
  scheduleTab.props.onClick();
  await environment.flush();
  const restoredZone = findAll(environment.snapshot(), (node) => node.type === 'input' && node.props['aria-label'] === 'cfgTimeZone')[0];
  assert.equal(restoredZone.props.value, 'Europe/London', 'the draft lives in the settings parent');
});

test('the settings page saves only changed fields with the snapshot revision and resets with unset ops', async () => {
  const environment = runtime();
  const { client } = await loadClient(environment.React);
  const fake = fakeConfigForm(readySnapshot());
  const { ctx, slots } = hostContext({
    services: {
      configForms: {
        get() {
          return fake.form;
        },
      },
    },
  });
  client.apply(ctx, {});
  environment.mount(slots[2].component, { view: 'page', t: (key) => key });
  await environment.flush();

  // Pick Wednesday through the searchable select.
  let tree = environment.snapshot();
  const weekdayTrigger = findAll(tree, (node) => node.type === 'button' && node.props['aria-label'] === 'cfgWeekday')[0];
  assert.ok(weekdayTrigger !== undefined);
  weekdayTrigger.props.onClick();
  await environment.flush();
  const wednesday = findAll(environment.snapshot(), (node) => node.props?.role === 'menuitem').find((option) => textOf(option) === 'weekday3');
  assert.ok(wednesday !== undefined, 'the searchable select opens its options');
  wednesday.props.onClick();
  await environment.flush();

  // Toggle a Run switch as well.
  tree = environment.snapshot();
  const runTab = findAll(tree, (node) => node.props?.role === 'tab').find((tab) => tab.props.id === 'command-code-models-tab-run');
  runTab.props.onClick();
  await environment.flush();
  tree = environment.snapshot();
  const proveSwitch = findAll(tree, (node) => node.props?.role === 'switch' && node.props['aria-label'] === 'cfgProve')[0];
  proveSwitch.props.onClick();
  await environment.flush();

  tree = environment.snapshot();
  const save = findAll(tree, (node) => node.type === 'button').find((node) => textOf(node) === 'cfgSave');
  assert.ok(save !== undefined, 'there is a save button');
  assert.equal(save.props.disabled, false);
  save.props.onClick();
  await environment.flush();
  assert.equal(fake.mutations.length, 1);
  assert.deepEqual(fake.mutations[0].ops, [
    { op: 'set', path: ['schedule', 'weekday'], value: 3 },
    { op: 'set', path: ['run', 'prove'], value: false },
  ]);
  assert.equal(fake.mutations[0].revision, 7);
  assert.match(textOf(environment.snapshot()), /cfgSaved/);

  const reset = findAll(environment.snapshot(), (node) => node.type === 'button').find((node) => textOf(node) === 'cfgDefaults');
  assert.ok(reset !== undefined, 'there is a restore-defaults button');
  reset.props.onClick();
  await environment.flush();
  assert.equal(fake.mutations.length, 2);
  assert.equal(fake.mutations[1].revision, 7);
  assert.equal(fake.mutations[1].ops.length, 12);
  assert.ok(fake.mutations[1].ops.every((op) => op.op === 'unset' && Array.isArray(op.path)));
});

test('the bundle settings page marks loading and unavailable states with data-plugin-settings', async () => {
  const environment = runtime();
  const { client } = await loadClient(environment.React);
  const { ctx, slots } = hostContext();
  client.apply(ctx, {});
  environment.mount(slots[2].component, { view: 'summary', t: (key) => key });
  assert.equal(textOf(environment.snapshot()), 'configSummary');
  environment.mount(slots[2].component, { view: 'page', t: (key) => key });
  const tree = environment.snapshot();
  const root = findAll(tree, (node) => node.props?.['data-plugin-settings'] === true)[0];
  assert.ok(root !== undefined, 'unavailable state is marked with data-plugin-settings');
  assert.equal(root.props['data-config-status'], 'unavailable');
  assert.match(textOf(tree), /cfgUnavailable/);
});

test('the registered locales use exact ids with matching keys and placeholders', async () => {
  const environment = runtime();
  const { client } = await loadClient(environment.React);
  const { ctx, dictionaries } = hostContext();
  client.apply(ctx, {});
  const dicts = dictionaries();
  assert.deepEqual(Object.keys(dicts).sort(), ['en', 'es', 'pt', 'zh']);
  const enKeys = Object.keys(dicts.en).sort();
  const placeholders = (value) => [...String(value).matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
  for (const language of ['pt', 'es', 'zh']) {
    assert.deepEqual(Object.keys(dicts[language]).sort(), enKeys, `${language} has the same keys as en`);
    for (const key of enKeys) {
      assert.equal(typeof dicts[language][key], 'string', `${language}.${key} is a string`);
      assert.ok(dicts[language][key].trim().length > 0, `${language}.${key} is not empty`);
      assert.deepEqual(placeholders(dicts[language][key]), placeholders(dicts.en[key]), `${language}.${key} keeps placeholders`);
    }
  }
});

test('the package publishes locale metadata for the four locales', () => {
  const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(pkg.version, '0.5.0');
  assert.equal(pkg.exports['./locale/*.json'], './locale/*.json');
  assert.ok(pkg.files.includes('locale/*.json'));
  for (const language of ['en', 'pt', 'es', 'zh']) {
    const data = JSON.parse(fs.readFileSync(new URL(`../locale/${language}.json`, import.meta.url), 'utf8'));
    assert.deepEqual(Object.keys(data.meta).sort(), ['description', 'title']);
    assert.equal(typeof data.meta.title, 'string');
    assert.ok(data.meta.title.trim().length > 0);
    assert.equal(typeof data.meta.description, 'string');
    assert.ok(data.meta.description.trim().length > 0);
  }
});

test('an empty payload does not crash the page', async () => {
  const environment = runtime();
  const { client } = await loadClient(environment.React);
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
