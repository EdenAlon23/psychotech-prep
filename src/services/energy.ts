import { ENERGY_CAP_FREE, ENERGY_COST, ENERGY_DAILY_REFILL } from '../data/pricing';
import type { FeatureKey } from '../models/plan';
import { currentPlan, paywallEnabled } from './entitlements';

const ENERGY_KEY = 'pp.energy.v1';

interface EnergyState {
  day: string;
  balance: number;
  /** Lifetime full simulations used on free (trial). */
  fullSimTrialUsed: boolean;
}

const today = () => new Date().toISOString().slice(0, 10);

function defaultState(): EnergyState {
  return { day: today(), balance: ENERGY_DAILY_REFILL, fullSimTrialUsed: false };
}

function read(): EnergyState {
  try {
    const raw = localStorage.getItem(ENERGY_KEY);
    if (!raw) return defaultState();
    const s = JSON.parse(raw) as EnergyState;
    if (s.day !== today()) {
      return {
        day: today(),
        balance: Math.min(ENERGY_CAP_FREE, ENERGY_DAILY_REFILL + Math.max(0, s.balance)),
        fullSimTrialUsed: Boolean(s.fullSimTrialUsed),
      };
    }
    return {
      day: s.day,
      balance: Number.isFinite(s.balance) ? s.balance : ENERGY_DAILY_REFILL,
      fullSimTrialUsed: Boolean(s.fullSimTrialUsed),
    };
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
  const s = read();
  if (feature === 'simulation_all' && !s.fullSimTrialUsed) {
    s.fullSimTrialUsed = true;
    write(s);
    return true;
  }
  const cost = energyCostFor(feature);
  if (s.balance < cost) return false;
  s.balance -= cost;
  write(s);
  return true;
}

/** Credit energy from a purchased pack (capped only for free UX soft cap + pack). */
export function creditEnergy(amount: number): number {
  const s = read();
  s.balance = Math.min(ENERGY_CAP_FREE + 200, s.balance + amount);
  write(s);
  return s.balance;
}

export function energySnapshot(): EnergyState & { unlimited: boolean } {
  const s = read();
  return { ...s, unlimited: energyUnlimited() };
}
