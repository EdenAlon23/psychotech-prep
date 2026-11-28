import { ENERGY_CAP_FREE, ENERGY_COST, ENERGY_DAILY_REFILL } from '../data/pricing';
import type { FeatureKey } from '../models/plan';
import { currentPlan, paywallEnabled } from './entitlements';

const ENERGY_KEY = 'pp.energy.v1';

export interface EnergyState {
  day: string;
  balance: number;
  /** Lifetime full simulations used on free (trial). */
  fullSimTrialUsed: boolean;
}

const today = () => new Date().toISOString().slice(0, 10);

/** Pure: roll a stored balance into a new calendar day (or keep same-day state). */
export function applyDailyRefill(
  state: EnergyState,
  day: string,
  refill = ENERGY_DAILY_REFILL,
  cap = ENERGY_CAP_FREE,
): EnergyState {
  if (state.day === day) {
    return {
      day: state.day,
      balance: Number.isFinite(state.balance) ? state.balance : refill,
      fullSimTrialUsed: Boolean(state.fullSimTrialUsed),
    };
  }
  return {
    day,
    balance: Math.min(cap, refill + Math.max(0, state.balance)),
    fullSimTrialUsed: Boolean(state.fullSimTrialUsed),
  };
}

/** Pure: spend energy for a feature (trial full-sim is free once). */
export function applySpend(
  state: EnergyState,
  feature: FeatureKey,
  cost: number,
): { ok: true; state: EnergyState } | { ok: false } {
  if (feature === 'simulation_all' && !state.fullSimTrialUsed) {
    return { ok: true, state: { ...state, fullSimTrialUsed: true } };
  }
  if (state.balance < cost) return { ok: false };
  return { ok: true, state: { ...state, balance: state.balance - cost } };
}

/** Pure: credit a purchased pack (soft upper bound so balances stay sane). */
export function applyCredit(state: EnergyState, amount: number, softCap = ENERGY_CAP_FREE + 200): EnergyState {
  return { ...state, balance: Math.min(softCap, state.balance + amount) };
}

function defaultState(): EnergyState {
  return { day: today(), balance: ENERGY_DAILY_REFILL, fullSimTrialUsed: false };
}

function read(): EnergyState {
  try {
    const raw = localStorage.getItem(ENERGY_KEY);
    if (!raw) return defaultState();
    const s = JSON.parse(raw) as EnergyState;
    return applyDailyRefill(s, today());
  } catch {
    return defaultState();
  }
}

function write(s: EnergyState): void {
  try {
    localStorage.setItem(ENERGY_KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

/** Paid plans never spend energy. */
export function energyUnlimited(): boolean {
  if (!paywallEnabled()) return true;
  const plan = currentPlan();
  return plan === 'plus' || plan === 'pro' || plan === 'org';
}

export function getEnergyBalance(): number {
  if (energyUnlimited()) return Infinity;
  return read().balance;
}

export function isFullSimTrialUsed(): boolean {
  return read().fullSimTrialUsed;
}

export function markFullSimTrialUsed(): void {
  const s = read();
  s.fullSimTrialUsed = true;
  write(s);
}

export function energyCostFor(feature: FeatureKey): number {
  switch (feature) {
    case 'practice_questions':
      return ENERGY_COST.practice;
    case 'simulation_short':
      return ENERGY_COST.simulation_short;
    case 'simulation_all':
      return ENERGY_COST.simulation_all;
    case 'focus_practice':
      return ENERGY_COST.focus_practice;
    case 'interview_coach':
      return ENERGY_COST.interview_coach;
    case 'personality_analysis':
      return ENERGY_COST.personality_analysis;
    default:
      return 0;
  }
}

export function canAffordEnergy(feature: FeatureKey): boolean {
  if (energyUnlimited()) return true;
  if (feature === 'simulation_all' && !isFullSimTrialUsed()) return true;
  return read().balance >= energyCostFor(feature);
}

/** Spend energy for a launch. Returns false if not enough. */
export function spendEnergy(feature: FeatureKey): boolean {
  if (energyUnlimited()) return true;
  const result = applySpend(read(), feature, energyCostFor(feature));
  if (!result.ok) return false;
  write(result.state);
  return true;
}

/** Credit energy from a purchased pack. */
export function creditEnergy(amount: number): number {
  const next = applyCredit(read(), amount);
  write(next);
  return next.balance;
}

/** Merge cloud energy balance into local storage (take the higher of the two balances). */
export function mergeCloudEnergy(cloud: { balance: number; fullSimTrialUsed: boolean } | null | undefined): void {
  if (!cloud) return;
  const local = read();
  write({
    day: today(),
    balance: Math.max(local.balance, cloud.balance),
    fullSimTrialUsed: local.fullSimTrialUsed || cloud.fullSimTrialUsed,
  });
}

export function energySnapshot(): EnergyState & { unlimited: boolean } {
  const s = read();
  return { ...s, unlimited: energyUnlimited() };
}
