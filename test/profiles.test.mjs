import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_PROFILE, primaryProfile, profileList } from '../lib/profiles.js';

test('a configured list is split, trimmed and emptied of blanks', () => {
  assert.deepEqual(profileList('web,headless'), ['web', 'headless']);
  assert.deepEqual(profileList(' web , headless , '), ['web', 'headless']);
  assert.deepEqual(profileList('headless,web'), ['headless', 'web']);
});

test('an absent or blank value falls back to the default profile', () => {
  assert.deepEqual(profileList(undefined), [DEFAULT_PROFILE]);
  assert.deepEqual(profileList(null), [DEFAULT_PROFILE]);
  assert.deepEqual(profileList(''), [DEFAULT_PROFILE]);
  assert.deepEqual(profileList(' , '), [DEFAULT_PROFILE]);
});

test('the first name is the profile the panel reads', () => {
  assert.equal(primaryProfile('web,headless'), 'web');
  assert.equal(primaryProfile(' headless , web '), 'headless');
  assert.equal(primaryProfile(undefined), DEFAULT_PROFILE);
});
