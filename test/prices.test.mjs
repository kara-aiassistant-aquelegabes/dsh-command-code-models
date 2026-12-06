import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { attachPrices, loadPrices, priceOf } from '../lib/prices.js';

function fixture(models, extra = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-prices-'));
  fs.mkdirSync(path.join(dir, 'data'), { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'data', 'prices.json'),
    JSON.stringify({ currency: 'USD', unit: 1000000, generatedAt: '2026-12-06T00:00:00.000Z', models, ...extra }),
  );
  return dir;
}

const MODELS = {
  'a/paid': { input: 0.16, output: 0.58, cacheRead: 0.016, cacheWrite: null, free: false, peak: { rates: {} }, deal: null },
  'b/free': { input: 0, output: 0, cacheRead: 0, cacheWrite: null, free: true, peak: null, deal: { label: 'Free', discountPercent: 100 } },
  'c/deal': { input: 0.3, output: 1.2, cacheRead: 0.06, cacheWrite: 2.5, free: false, peak: null, deal: { label: '50% off', discountPercent: 50 } },
};

test('the artifact loads with its currency and unit', () => {
  const prices = loadPrices(fixture(MODELS));
  assert.equal(prices.currency, 'USD');
  assert.equal(prices.unit, 1000000);
  assert.deepEqual(Object.keys(prices.models).sort(), ['a/paid', 'b/free', 'c/deal']);
});

test('a missing artifact is undefined, not an empty table', () => {
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-prices-none-'));
  assert.equal(loadPrices(empty), undefined);
  assert.equal(loadPrices(path.join(empty, 'nope')), undefined);
});

test('a broken artifact degrades to undefined', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-prices-broken-'));
  fs.mkdirSync(path.join(dir, 'data'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'data', 'prices.json'), '{not json');
  assert.equal(loadPrices(dir), undefined);
});

test('priceOf keeps numbers, marks free, peak and the deal label', () => {
  const prices = loadPrices(fixture(MODELS));
  assert.deepEqual(priceOf(prices, 'a/paid'), {
    input: 0.16,
    output: 0.58,
    cacheRead: 0.016,
    cacheWrite: null,
    free: false,
    peak: true,
    deal: null,
  });
  assert.equal(priceOf(prices, 'b/free').free, true);
  assert.equal(priceOf(prices, 'c/deal').deal, '50% off');
  assert.equal(priceOf(prices, 'missing/model'), undefined);
});

test('a non-numeric field becomes null instead of NaN', () => {
  const prices = loadPrices(fixture({ 'd/odd': { input: '$undefined', output: 1, cacheRead: null, cacheWrite: undefined } }));
  const price = priceOf(prices, 'd/odd');
  assert.equal(price.input, null);
  assert.equal(price.output, 1);
  assert.equal(price.cacheRead, null);
  assert.equal(price.cacheWrite, null);
  assert.equal(price.free, false, 'an unknown input is not free');
});

test('attachPrices keeps every model and reports the ones without a price', () => {
  const prices = loadPrices(fixture(MODELS));
  const models = [{ id: 'a/paid' }, { id: 'b/free' }, { id: 'z/unknown' }];
  const result = attachPrices(models, prices);
  assert.equal(result.models.length, 3);
  assert.deepEqual(result.missing, ['z/unknown']);
  assert.equal(result.models[0].price.input, 0.16);
  assert.equal(result.models[2].price, undefined);
  assert.equal(result.currency, 'USD');
});

test('without an artifact every model is reported as missing', () => {
  const result = attachPrices([{ id: 'a/paid' }], undefined);
  assert.deepEqual(result.missing, ['a/paid']);
  assert.equal(result.currency, 'USD');
  assert.equal(result.unit, 1000000);
});
