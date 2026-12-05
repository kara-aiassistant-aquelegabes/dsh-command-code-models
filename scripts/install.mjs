#!/usr/bin/env node
/**
 * Install this bundle into a DSH profile.
 *
 * Three writes, in this order: pnpm links the package, the profile manifest
 * declares it as a bundle, and the profile patch sets `schedule.enabled: false`
 * so the first boot does not start a refresh on its own. A running host is not
 * restarted here: the caller decides when to drop the session.
 *
 * The profile manifest is written after pnpm so a boot between the two cannot
 * name a bundle that is not resolvable.
 *
 * Usage:
 *   node scripts/install.mjs [--profile web] [--dry-run]
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const BUNDLE = '@kara/dsh-command-code-models';
export const ROW_ID = 'command-code-models';
const DSH_CLI = '/usr/local/lib/node_modules/@deepseek-ai/dsh/lib/bin.js';

/**
 * Add the bundle name to the manifest's ordered bundle list, once.
 *
 * @param {object} manifest - parsed profile package.json
 * @param {string} name
 * @returns {{manifest: object, changed: boolean}}
 */
export function ensureBundle(manifest, name = BUNDLE) {
  const profile = manifest?.dsh?.profile ?? {};
  const bundles = Array.isArray(profile.bundles) ? [...profile.bundles] : [];
  if (bundles.includes(name)) return { manifest, changed: false };
  bundles.push(name);
  return {
    manifest: { ...manifest, dsh: { ...(manifest.dsh ?? {}), profile: { ...profile, bundles } } },
    changed: true,
  };
}

/**
 * Set `schedule.enabled: false` for this row in a profile patch, without
 * touching another row.
 *
 * An existing override for the row is rewritten only when it has no `schedule`
 * section; a schedule the operator already configured is left alone.
 *
 * @param {string} text - the profile patch
 * @param {string} id
 * @returns {{text: string, changed: boolean, reason?: string}}
 */
export function ensureOverride(text, id = ROW_ID) {
  const lines = String(text ?? '').split('\n');
  const start = lines.findIndex((line) => new RegExp(`^- id: ${id}\\s*$`).test(line));
  if (start === -1) {
    const block = [`- id: ${id}`, '  config:', '    schedule:', '      enabled: false'];
    const body = [...lines];
    while (body.length > 0 && body.at(-1).trim() === '') body.pop();
    return { text: [...body, ...block, ''].join('\n'), changed: true };
  }
  let end = lines.length;
  for (let index = start + 1; index < lines.length; index += 1) {
    if (/^- /.test(lines[index])) {
      end = index;
      break;
    }
  }
  const region = lines.slice(start, end).join('\n');
  if (/^\s+schedule:\s*$/m.test(region)) return { text, changed: false, reason: 'the row already has a schedule override' };
  const block = [`- id: ${id}`, '  config:', '    schedule:', '      enabled: false'];
  return { text: [...lines.slice(0, start), ...block, ...lines.slice(end)].join('\n'), changed: true };
}

/** @param {string} file */
function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

/**
 * @param {object} options
 * @param {string} options.profile
 * @param {boolean} [options.dryRun]
 * @param {string} [options.dshHome]
 * @param {string} [options.pluginDir]
 * @param {Function} [options.run] - injected for tests
 */
export function install({ profile = 'web', dryRun = false, dshHome, pluginDir, run = spawnSync } = {}) {
  const home = dshHome ?? process.env.DSH_HOME ?? path.join(os.homedir(), '.dsh');
  const dir = pluginDir ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const profileDir = path.join(home, 'profiles', profile);
  const manifestFile = path.join(profileDir, 'package.json');
  const patchFile = path.join(profileDir, 'cordis.patch.yml');
  const steps = [];

  if (!fs.existsSync(manifestFile)) {
    throw new Error(`profile "${profile}" has no package.json at ${manifestFile}`);
  }

  if (dryRun) {
    const manifest = ensureBundle(readJson(manifestFile));
    const patch = ensureOverride(fs.readFileSync(patchFile, 'utf8'));
    return {
      dryRun: true,
      profile,
      pluginDir: dir,
      bundleAlreadyDeclared: !manifest.changed,
      patchAlreadyOverridden: !patch.changed,
      command: ['plugin', '--profile', profile, 'add', `link:${dir}`],
    };
  }

  const linked = run(process.execPath, [DSH_CLI, 'plugin', '--profile', profile, 'add', `link:${dir}`], {
    stdio: 'inherit',
  });
  if (linked.status !== 0) throw new Error(`pnpm add link:${dir} exited ${linked.status ?? 'signal'}`);
  steps.push('linked the package into the profile');

  const declared = ensureBundle(readJson(manifestFile));
  if (declared.changed) {
    fs.writeFileSync(manifestFile, `${JSON.stringify(declared.manifest, null, 2)}\n`);
    steps.push(`declared ${BUNDLE} in dsh.profile.bundles`);
  } else {
    steps.push(`${BUNDLE} was already in dsh.profile.bundles`);
  }

  const patched = ensureOverride(fs.readFileSync(patchFile, 'utf8'));
  if (patched.changed) {
    fs.copyFileSync(patchFile, `${patchFile}.bak-install`);
    fs.writeFileSync(patchFile, patched.text);
    steps.push('set schedule.enabled: false in the profile patch');
  } else {
    steps.push(patched.reason ?? 'the profile patch already carries the override');
  }

  const dump = run(process.execPath, [DSH_CLI, '--profile', profile, '--dump-config'], { encoding: 'utf8' });
  const composed = String(dump.stdout ?? '');
  const appears = composed.includes(ROW_ID);
  steps.push(appears ? `the composed profile lists ${ROW_ID}` : `WARNING: ${ROW_ID} is not in the composed profile`);
  if (dump.status !== 0) steps.push(`--dump-config exited ${dump.status ?? 'signal'}`);

  return { dryRun: false, profile, pluginDir: dir, appears, steps, ok: appears && dump.status === 0 };
}

/**
 * The `github:owner/repo` slug of this package, from its `repository.url`.
 *
 * @param {object} pkg - parsed package.json
 * @returns {string | undefined}
 */
export function repositorySlug(pkg) {
  const url = pkg?.repository?.url;
  if (typeof url !== 'string') return undefined;
  const match = url.match(/github\.com[/:]([^/]+)\/([^/#]+?)(?:\.git)?(?:#.*)?$/);
  if (match === null) return undefined;
  return `${match[1]}/${match[2]}`;
}

/**
 * The newest release tag of a checkout, or `v<version>` when the tree is not a
 * git repository.
 *
 * @param {string} dir @param {string} version @param {Function} [run]
 * @returns {string | undefined}
 */
export function latestTag(dir, version, run = spawnSync) {
  const described = run('git', ['-C', dir, 'describe', '--tags', '--abbrev=0'], { encoding: 'utf8' });
  if (described?.status === 0) {
    const tag = String(described.stdout ?? '').trim();
    if (tag.length > 0) return tag;
  }
  return typeof version === 'string' && version.length > 0 ? `v${version}` : undefined;
}

/**
 * Pin the profile's dependency to a release tag, so the host runs a named
 * release and updating is a tag change plus `pnpm install`.
 *
 * A moving branch would be shorter to write and worse to run: it lets a push
 * change the code of a component that writes the profile on a schedule.
 *
 * @param {object} options
 * @param {string} [options.profile]
 * @param {string} [options.tag] - defaults to the checkout's newest tag
 * @param {boolean} [options.dryRun]
 * @param {string} [options.dshHome]
 * @param {string} [options.pluginDir]
 * @param {Function} [options.run]
 */
export function pin({ profile = 'web', tag, dryRun = false, dshHome, pluginDir, run = spawnSync } = {}) {
  const home = dshHome ?? process.env.DSH_HOME ?? path.join(os.homedir(), '.dsh');
  const dir = pluginDir ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const manifestFile = path.join(home, 'profiles', profile, 'package.json');
  if (!fs.existsSync(manifestFile)) throw new Error(`profile "${profile}" has no package.json at ${manifestFile}`);

  const pkg = readJson(path.join(dir, 'package.json'));
  const slug = repositorySlug(pkg);
  if (slug === undefined) throw new Error(`${dir}/package.json carries no github repository url`);
  const release = tag ?? latestTag(dir, pkg.version, run);
  if (release === undefined) throw new Error('no release tag: tag the checkout first');

  const specifier = `github:${slug}#${release}`;
  const manifest = readJson(manifestFile);
  const before = manifest.dependencies?.[BUNDLE];
  if (before === specifier) return { changed: false, specifier, before, profile, dryRun };
  const next = {
    ...manifest,
    dependencies: { ...(manifest.dependencies ?? {}), [BUNDLE]: specifier },
  };
  if (dryRun === false) {
    fs.copyFileSync(manifestFile, `${manifestFile}.bak-pin`);
    fs.writeFileSync(manifestFile, `${JSON.stringify(next, null, 2)}\n`);
  }
  return { changed: true, specifier, before: before ?? null, profile, dryRun };
}

const invoked = process.argv[1] === undefined ? '' : path.resolve(process.argv[1]);
if (invoked === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const profileArg = argv.find((argument) => argument.startsWith('--profile='));
  const tagArg = argv.find((argument) => argument.startsWith('--tag='));
  const profile = profileArg === undefined ? 'web' : profileArg.slice('--profile='.length);
  const dryRun = argv.includes('--dry-run');
  const tag = tagArg === undefined ? undefined : tagArg.slice('--tag='.length);
  try {
    if (argv.includes('--pin')) {
      const result = pin({ profile, tag, dryRun });
      console.log(JSON.stringify(result, null, 2));
      if (result.changed && dryRun === false) {
        console.log('\nnow run `pnpm -C ~/.dsh/profiles/' + profile + ' install`, then restart `dsh web`.');
      }
    } else {
      const result = install({ profile, dryRun });
      console.log(JSON.stringify(result, null, 2));
      if (dryRun === false && result.ok === false) {
        console.error('\nthe bundle is installed but the composed profile does not list the row; read the dump above.');
        process.exit(1);
      }
      if (dryRun === false) console.log('\nrestart `dsh web` to load the bundle. A restart ends the sessions running in it.');
    }
  } catch (error) {
    console.error(`error: ${error?.message ?? error}`);
    process.exit(1);
  }
}
