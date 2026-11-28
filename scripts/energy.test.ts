import assert from 'node:assert/strict';
import { ENERGY_COST, ENERGY_DAILY_REFILL, ENERGY_CAP_FREE, annualSavingsPercent, skuPrice } from '../src/data/pricing';
import { PRICING_SKUS } from '../src/data/pricing';

assert.equal(ENERGY_COST.practice, 1);
assert.equal(ENERGY_COST.simulation_all, 5);
assert.equal(ENERGY_DAILY_REFILL, 8);
assert.equal(ENERGY_CAP_FREE, 12);

const plusMonth = PRICING_SKUS.find((s) => s.id === 'plus_month')!;
const plusYear = PRICING_SKUS.find((s) => s.id === 'plus_year')!;
assert.equal(skuPrice(plusMonth), '₪39');
assert.equal(skuPrice(plusYear), '₪149');
const save = annualSavingsPercent(plusMonth, plusYear);
// ₪39×12=₪468 vs ₪149/yr ≈ 68% off vs paying monthly all year
assert.ok(save !== null && save >= 60 && save <= 75);

assert.ok(PRICING_SKUS.some((s) => s.id === 'org_25' && s.seats === 25));
assert.ok(PRICING_SKUS.some((s) => s.plan === 'energy' && s.energy === 100));

console.log('energy / pricing catalogue checks passed');
