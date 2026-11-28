import type { ExamId } from './exams';
import type { BillingInterval, PlanId } from '../models/plan';

/** Energy cost to start a session (free tier). Paid plans do not spend energy. */
export const ENERGY_COST = {
  practice: 1,
  simulation_short: 2,
  simulation_all: 5,
  focus_practice: 2,
  interview_coach: 1,
  personality_analysis: 1,
} as const;

export const ENERGY_DAILY_REFILL = 8;
export const ENERGY_CAP_FREE = 12;

export type PricingSkuId =
  | 'plus_month'
  | 'plus_year'
  | 'plus_lifetime'
  | 'pro_month'
  | 'pro_year'
  | 'pro_lifetime'
  | 'pass_once'
  | 'energy_s'
  | 'energy_m'
  | 'energy_l'
  | 'org_10'
  | 'org_25'
  | 'org_50';

export interface PricingSku {
  id: PricingSkuId;
  plan: PlanId | 'energy';
  audience: 'individual' | 'org' | 'energy';
  billing: BillingInterval;
  /** Display price, overridable via env. */
  priceIls: string;
  /** Extra energy granted (energy packs only). */
  energy?: number;
  seats?: number;
  months?: number;
  checkoutEnv: string;
  priceEnv: string;
}

const readEnv = (): Record<string, string | undefined> => {
  try {
    return (import.meta.env ?? {}) as Record<string, string | undefined>;
  } catch {
    return {};
  }
};

const env = (key: string, fallback: string): string => {
  const v = readEnv()[key];
  return v && v.length > 0 ? v : fallback;
};

export const PRICING_SKUS: PricingSku[] = [
  { id: 'plus_month', plan: 'plus', audience: 'individual', billing: 'month', priceIls: '₪39', months: 1, checkoutEnv: 'VITE_CHECKOUT_URL_PLUS_MONTHLY', priceEnv: 'VITE_PRICE_PLUS_MONTHLY' },
  { id: 'plus_year', plan: 'plus', audience: 'individual', billing: 'year', priceIls: '₪149', months: 12, checkoutEnv: 'VITE_CHECKOUT_URL_PLUS_YEARLY', priceEnv: 'VITE_PRICE_PLUS_YEARLY' },
  { id: 'plus_lifetime', plan: 'plus', audience: 'individual', billing: 'lifetime', priceIls: '₪299', months: 1200, checkoutEnv: 'VITE_CHECKOUT_URL_PLUS_LIFETIME', priceEnv: 'VITE_PRICE_PLUS_LIFETIME' },
  { id: 'pro_month', plan: 'pro', audience: 'individual', billing: 'month', priceIls: '₪59', months: 1, checkoutEnv: 'VITE_CHECKOUT_URL_PRO_MONTHLY', priceEnv: 'VITE_PRICE_PRO_MONTHLY' },
  { id: 'pro_year', plan: 'pro', audience: 'individual', billing: 'year', priceIls: '₪249', months: 12, checkoutEnv: 'VITE_CHECKOUT_URL_PRO_YEARLY', priceEnv: 'VITE_PRICE_PRO_YEARLY' },
  { id: 'pro_lifetime', plan: 'pro', audience: 'individual', billing: 'lifetime', priceIls: '₪499', months: 1200, checkoutEnv: 'VITE_CHECKOUT_URL_PRO_LIFETIME', priceEnv: 'VITE_PRICE_PRO_LIFETIME' },
  { id: 'pass_once', plan: 'plus', audience: 'individual', billing: 'once', priceIls: '₪99', months: 3, checkoutEnv: 'VITE_CHECKOUT_URL', priceEnv: 'VITE_PASS_PRICE' },
  { id: 'energy_s', plan: 'energy', audience: 'energy', billing: 'once', priceIls: '₪9', energy: 15, checkoutEnv: 'VITE_CHECKOUT_URL_ENERGY_S', priceEnv: 'VITE_PRICE_ENERGY_S' },
  { id: 'energy_m', plan: 'energy', audience: 'energy', billing: 'once', priceIls: '₪19', energy: 40, checkoutEnv: 'VITE_CHECKOUT_URL_ENERGY_M', priceEnv: 'VITE_PRICE_ENERGY_M' },
  { id: 'energy_l', plan: 'energy', audience: 'energy', billing: 'once', priceIls: '₪39', energy: 100, checkoutEnv: 'VITE_CHECKOUT_URL_ENERGY_L', priceEnv: 'VITE_PRICE_ENERGY_L' },
  { id: 'org_10', plan: 'org', audience: 'org', billing: 'year', priceIls: '₪1,190', seats: 10, months: 12, checkoutEnv: 'VITE_CHECKOUT_URL_ORG_10', priceEnv: 'VITE_PRICE_ORG_10' },
  { id: 'org_25', plan: 'org', audience: 'org', billing: 'year', priceIls: '₪2,490', seats: 25, months: 12, checkoutEnv: 'VITE_CHECKOUT_URL_ORG_25', priceEnv: 'VITE_PRICE_ORG_25' },
  { id: 'org_50', plan: 'org', audience: 'org', billing: 'year', priceIls: '₪4,490', seats: 50, months: 12, checkoutEnv: 'VITE_CHECKOUT_URL_ORG_50', priceEnv: 'VITE_PRICE_ORG_50' },
];

export function skuPrice(sku: PricingSku): string {
  return env(sku.priceEnv, sku.priceIls);
}

export function skuCheckout(
  sku: PricingSku,
  examId?: ExamId,
  envMap: Record<string, string | undefined> = readEnv(),
): string | undefined {
  if (sku.id === 'pass_once' && examId) {
    const perExam = envMap[`VITE_CHECKOUT_URL_${examId.toUpperCase()}`];
    if (perExam) return perExam;
  }
  return envMap[sku.checkoutEnv] || (sku.id === 'pass_once' ? envMap.VITE_CHECKOUT_URL : undefined);
}

export function orgContactEmail(): string {
  return env('VITE_ORG_CONTACT_EMAIL', 'hello@psychotechprep.com');
}

/** Monthly-equivalent label for annual SKUs (marketing). */
export function monthlyEquivalent(sku: PricingSku): string | null {
  if (sku.billing !== 'year' || !sku.months) return null;
  const raw = skuPrice(sku).replace(/[^\d.]/g, '');
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return null;
  return `₪${Math.round(n / 12)}`;
}

export function annualSavingsPercent(monthlySku: PricingSku, yearlySku: PricingSku): number | null {
  const m = Number(skuPrice(monthlySku).replace(/[^\d.]/g, ''));
  const y = Number(skuPrice(yearlySku).replace(/[^\d.]/g, ''));
  if (!m || !y) return null;
  return Math.round((1 - y / (m * 12)) * 100);
}
