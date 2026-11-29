import { getCachedCloudUser } from './cloud';
import { currentPlan, paywallEnabled } from './entitlements';
import { getProfile } from './profile';

export type FunnelStep = 'login' | 'exam' | 'plan' | 'ready';

const PLAN_CHOSEN_KEY = 'pp.funnel.planChosen.v1';

export function hasChosenPlan(): boolean {
  if (!paywallEnabled()) return true;
  if (currentPlan() !== 'free') return true;
  try {
    return localStorage.getItem(PLAN_CHOSEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markPlanChosen(): void {
  try {
    localStorage.setItem(PLAN_CHOSEN_KEY, '1');
  } catch {
    /* ignore */
  }
}

export function resolveFunnel(): FunnelStep {
  if (!getCachedCloudUser()) return 'login';
  if (!getProfile()) return 'exam';
  if (paywallEnabled() && !hasChosenPlan()) return 'plan';
  return 'ready';
}

export function funnelPath(step: FunnelStep = resolveFunnel(), next?: string): string {
  const fallback = next && next.startsWith('/') ? next : undefined;
  switch (step) {
    case 'login':
      return `/account?next=${encodeURIComponent(fallback ?? '/start')}`;
    case 'exam':
      return '/start';
    case 'plan':
      return `/upgrade?next=${encodeURIComponent(fallback ?? '/app')}`;
    default:
      return fallback ?? '/app';
  }
}

export function sanitizeNext(raw: string | null | undefined, fallback = '/app'): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return fallback;
  return raw;
}
