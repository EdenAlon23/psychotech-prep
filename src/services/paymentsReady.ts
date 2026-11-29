import { PRICING_SKUS, skuCheckout, type PricingSku } from '../data/pricing';

export type SkuReadiness = {
  sku: PricingSku;
  hasCheckout: boolean;
};

/** Which catalogue SKUs already have a Lemon checkout URL in env. */
export function listSkuReadiness(): SkuReadiness[] {
  return PRICING_SKUS.map((sku) => ({
    sku,
    hasCheckout: Boolean(skuCheckout(sku)),
  }));
}

export function paymentsSummary(): {
  paywallOn: boolean;
  configured: number;
  total: number;
  missing: PricingSkuId[];
} {
  const rows = listSkuReadiness();
  let paywallOn = false;
  try {
    const v = String(import.meta.env?.VITE_PAYWALL ?? 'on').toLowerCase();
    paywallOn = v !== 'off' && v !== '0' && v !== 'false';
  } catch {
    paywallOn = false;
  }
  const missing = rows.filter((r) => !r.hasCheckout).map((r) => r.sku.id);
  return {
    paywallOn,
    configured: rows.length - missing.length,
    total: rows.length,
    missing,
  };
}

type PricingSkuId = (typeof PRICING_SKUS)[number]['id'];
