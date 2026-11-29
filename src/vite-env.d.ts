/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Embedded at build time — "on" for freemium, "off" only when VITE_PAYWALL_FORCE_OFF=1. */
  readonly VITE_PAYWALL?: string;
  /** Hosted checkout link (Lemon Squeezy) for the one-time exam pass. */
  readonly VITE_CHECKOUT_URL?: string;
  readonly VITE_CHECKOUT_URL_PLUS_MONTHLY?: string;
  readonly VITE_CHECKOUT_URL_PLUS_YEARLY?: string;
  readonly VITE_CHECKOUT_URL_PRO_MONTHLY?: string;
  readonly VITE_CHECKOUT_URL_PRO_YEARLY?: string;
  readonly VITE_CHECKOUT_URL_ENERGY_S?: string;
  readonly VITE_CHECKOUT_URL_ENERGY_M?: string;
  readonly VITE_CHECKOUT_URL_ENERGY_L?: string;
  readonly VITE_CHECKOUT_URL_ORG_10?: string;
  readonly VITE_CHECKOUT_URL_ORG_25?: string;
  readonly VITE_CHECKOUT_URL_ORG_50?: string;
  /**
   * Per-exam checkout links, e.g. VITE_CHECKOUT_URL_SAT, VITE_CHECKOUT_URL_PSYCHOMETRIC.
   * Fall back to VITE_CHECKOUT_URL when an exam has no link of its own.
   */
  readonly [key: `VITE_CHECKOUT_URL_${string}`]: string | undefined;
  readonly VITE_PASS_PRICE?: string;
  readonly VITE_PASS_DAYS?: string;
  readonly VITE_PRICE_PLUS_MONTHLY?: string;
  readonly VITE_PRICE_PLUS_YEARLY?: string;
  readonly VITE_PRICE_PRO_MONTHLY?: string;
  readonly VITE_PRICE_PRO_YEARLY?: string;
  readonly VITE_PRICE_ENERGY_S?: string;
  readonly VITE_PRICE_ENERGY_M?: string;
  readonly VITE_PRICE_ENERGY_L?: string;
  readonly VITE_PRICE_ORG_10?: string;
  readonly VITE_PRICE_ORG_25?: string;
  readonly VITE_PRICE_ORG_50?: string;
  readonly VITE_ORG_CONTACT_EMAIL?: string;
  readonly VITE_GA_MEASUREMENT_ID?: string;
  readonly VITE_ADSENSE_CLIENT?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
