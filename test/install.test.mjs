import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { BUNDLE, ensureBundle, ensureOverride, install } from '../scripts/install.mjs';

test('the bundle is declared once, at the end of the list', () => {
  const manifest = { dsh: { profile: { bundles: ['@deepseek-ai/dsh-base'], patchReload: 'live' } }, dependencies: {} };
  const first = ensureBundle(manifest);
  assert.equal(first.changed, true);
  assert.deepEqual(first.manifest.dsh.profile.bundles, ['@deepseek-ai/dsh-base', BUNDLE]);
  assert.equal(first.manifest.dsh.profile.patchReload, 'live', 'other profile keys survive');
  assert.equal(first.manifest.dependencies !== undefined, true);
  const again = ensureBundle(first.manifest);
  assert.equal(again.changed, false);
});

test('a manifest without a bundle list gets one', () => {
  const manifest = { name: 'profile' };
  const result = ensureBundle(manifest);
  assert.deepEqual(result.manifest.dsh.profile.bundles, [BUNDLE]);
});

test('the override is appended when the row is absent', () => {
  const text = '- id: llm-pi-ai\n  config:\n    providers: {}\n';
  const result = ensureOverride(text);
  assert.equal(result.changed, true);
  assert.match(result.text, /^- id: command-code-models$/m);
  assert.match(result.text, /^ {4}schedule:$/m);
  assert.match(result.text, /^ {6}enabled: false$/m);
  assert.ok(result.text.startsWith('- id: llm-pi-ai'), 'the existing row keeps its place');
});

test('a row that already has a schedule override is left alone', () => {
  const text = '- id: command-code-models\n  config:\n    schedule:\n      enabled: true\n      time: "04:00"\n- id: other\n  config: {}\n';
  const result = ensureOverride(text);
  assert.equal(result.changed, false);
  assert.equal(result.text, text);
  assert.match(result.reason, /already has a schedule/);
});

test('an override without a schedule section is replaced in place, not duplicated', () => {
  const text = '- id: command-code-models\n  config:\n    paths:\n      stateDir: ""\n- id: other\n  config: {}\n';
  const result = ensureOverride(text);
  assert.equal(result.changed, true);
  const occurrences = result.text.match(/^- id: command-code-models$/gm) ?? [];
  assert.equal(occurrences.length, 1);
  assert.match(result.text, /^- id: other$/m);
});

test('a dry run reports what it would do and writes nothing', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-install-'));
  const profileDir = path.join(home, 'profiles', 'web');
  fs.mkdirSync(profileDir, { recursive: true });
  const manifestFile = path.join(profileDir, 'package.json');
  const patchFile = path.join(profileDir, 'cordis.patch.yml');
  fs.writeFileSync(manifestFile, JSON.stringify({ dsh: { profile: { bundles: [] } } }, null, 2));
  fs.writeFileSync(patchFile, '- id: llm-pi-ai\n  config:\n    providers: {}\n');
  const before = fs.readFileSync(patchFile, 'utf8');

  const result = install({ dryRun: true, dshHome: home, pluginDir: '/app/data/command-code/plugin', profile: 'web' });
  assert.equal(result.dryRun, true);
  assert.equal(result.bundleAlreadyDeclared, false);
  assert.equal(result.patchAlreadyOverridden, false);
  assert.deepEqual(result.command, ['plugin', '--profile', 'web', 'add', 'link:/app/data/command-code/plugin']);
  assert.equal(fs.readFileSync(patchFile, 'utf8'), before, 'the dry run wrote nothing');
  assert.deepEqual(JSON.parse(fs.readFileSync(manifestFile, 'utf8')).dsh.profile.bundles, []);
});

test('a missing profile is refused before anything runs', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-install-empty-'));
  assert.throws(() => install({ dryRun: true, dshHome: home, profile: 'nope' }), /no package.json/);
});
