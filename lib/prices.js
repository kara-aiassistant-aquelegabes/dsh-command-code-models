/**
 * Price lookup.
 *
 * The toolkit writes `data/prices.json` from the same registry page the model
 * catalogue comes from, so a price and a model are collected in the same run.
 * This module only reads that artifact and answers per model id: the panel needs
 * the numbers, not a second parser of the vendor's page.
 *
 * The artifact normalises the two placeholders the page itself uses: the literal
 * string "$undefined" for an absent field, and zeros for a model with no charge.
 * A zero here is a fact ("Free"), a missing value is not.
 *
 * @module @kara/dsh-command-code-models/prices
 */

import fs from 'node:fs';
import path from 'node:path';

/**
 * Load the price artifact, or undefined when the toolkit has not produced one.
 *
 * @param {string} toolkitDir
 * @returns {{models: Record<string, object>, currency: string, unit: number, generatedAt?: string} | undefined}
 */
export function loadPrices(toolkitDir) {
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(path.join(toolkitDir, 'data', 'prices.json'), 'utf8'));
  } catch {
    return undefined;
  }
  const models = parsed?.models;
  if (models === null || typeof models !== 'object') return undefined;
  return {
    models,
    currency: typeof parsed.currency === 'string' ? parsed.currency : 'USD',
    unit: Number(parsed.unit ?? 1_000_000),
    generatedAt: typeof parsed.generatedAt === 'string' ? parsed.generatedAt : undefined,
  };
}

/**
 * One model's price, reduced to what the panel shows.
 *
 * @param {{models: Record<string, object>} | undefined} prices
 * @param {string} id
 * @returns {{input: number | null, output: number | null, cacheRead: number | null, cacheWrite: number | null, free: boolean, peak: boolean, deal: string | null} | undefined}
 */
export function priceOf(prices, id) {
  const record = prices?.models?.[id];
  if (record === null || record === undefined) return undefined;
  const value = (field) => (typeof record[field] === 'number' && Number.isFinite(record[field]) ? record[field] : null);
  return {
    input: value('input'),
    output: value('output'),
    cacheRead: value('cacheRead'),
    cacheWrite: value('cacheWrite'),
    free: record.free === true,
    peak: record.peak !== null && typeof record.peak === 'object',
    deal: typeof record.deal?.label === 'string' ? record.deal.label : null,
  };
}

/**
 * Attach a price to every model of a catalogue, and report how many lack one.
 *
 * @param {object[]} models
 * @param {{models: Record<string, object>} | undefined} prices
 * @returns {{models: object[], missing: string[], currency: string, unit: number}}
 */
export function attachPrices(models, prices) {
  const missing = [];
  const priced = models.map((model) => {
    const price = priceOf(prices, model.id);
    if (price === undefined) missing.push(model.id);
    return price === undefined ? model : { ...model, price };
  });
  return {
    models: priced,
    missing,
    currency: prices?.currency ?? 'USD',
    unit: prices?.unit ?? 1_000_000,
  };
}
