import assert from 'node:assert/strict';
import {
  ENERGY_COST,
  ENERGY_DAILY_REFILL,
  ENERGY_CAP_FREE,
  annualSavingsPercent,
  skuPrice,
  PRICING_SKUS,
} from '../src/data/pricing';
import { applyCredit, applyDailyRefill, applySpend, energyCostFor } from '../src/services/energy';

assert.equal(ENERGY_COST.practice, 1);
assert.equal(ENERGY_COST.simulation_all, 5);
assert.equal(ENERGY_DAILY_REFILL, 8);
assert.equal(ENERGY_CAP_FREE, 12);

const plusMonth = PRICING_SKUS.find((s) => s.id === 'plus_month')!;
const plusYear = PRICING_SKUS.find((s) => s.id === 'plus_year')!;
assert.equal(skuPrice(plusMonth), '₪39');
assert.equal(skuPrice(plusYear), '₪149');
const save = annualSavingsPercent(plusMonth, plusYear);
assert.ok(save !== null && save >= 60 && save <= 75);

assert.ok(PRICING_SKUS.some((s) => s.id === 'org_25' && s.seats === 25));
assert.ok(PRICING_SKUS.some((s) => s.plan === 'energy' && s.energy === 100));

// Daily refill: same day unchanged; new day adds refill capped at ENERGY_CAP_FREE
const day1 = applyDailyRefill({ day: '2026-11-28', balance: 3, fullSimTrialUsed: false }, '2026-11-28');
assert.equal(day1.balance, 3);
const day2 = applyDailyRefill({ day: '2026-11-28', balance: 3, fullSimTrialUsed: true }, '2026-11-29');
assert.equal(day2.day, '2026-11-29');
assert.equal(day2.balance, Math.min(ENERGY_CAP_FREE, ENERGY_DAILY_REFILL + 3));
assert.equal(day2.fullSimTrialUsed, true);
const capped = applyDailyRefill({ day: '2026-11-28', balance: 12, fullSimTrialUsed: false }, '2026-11-29');
assert.equal(capped.balance, ENERGY_CAP_FREE);

// Spend + lifetime full-sim trial
const base = { day: '2026-11-29', balance: 8, fullSimTrialUsed: false };
const trial = applySpend(base, 'simulation_all', energyCostFor('simulation_all'));
assert.equal(trial.ok, true);
if (trial.ok) {
  assert.equal(trial.state.fullSimTrialUsed, true);
  assert.equal(trial.state.balance, 8, 'trial does not spend energy');
}
const afterTrial = applySpend(
  { day: '2026-11-29', balance: 8, fullSimTrialUsed: true },
  'simulation_all',
  energyCostFor('simulation_all'),
);
assert.equal(afterTrial.ok, true);
if (afterTrial.ok) assert.equal(afterTrial.state.balance, 3);

const broke = applySpend(
  { day: '2026-11-29', balance: 1, fullSimTrialUsed: true },
  'simulation_short',
  energyCostFor('simulation_short'),
);
assert.equal(broke.ok, false);

const practice = applySpend(base, 'practice_questions', energyCostFor('practice_questions'));
assert.equal(practice.ok, true);
if (practice.ok) assert.equal(practice.state.balance, 7);

const credited = applyCredit({ day: '2026-11-29', balance: 2, fullSimTrialUsed: false }, 40);
assert.equal(credited.balance, 42);

console.log('energy / pricing catalogue checks passed');
