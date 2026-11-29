import type { QuizPlan } from '../models/attempt';
import type { Access, FeatureKey, License, Limit, PlanId } from '../models/plan';
import { EXAMS, type ExamId } from '../data/exams';
import { getCachedCloudPlan } from './cloud';
import { currentExam } from './profile';

/**
 * Plans and their limits. The single place to change what is free and what is paid.
 *
 * Paywall is ON by default (freemium). Set VITE_PAYWALL_FORCE_OFF=1 only for unlock-all builds.
 * Free uses daily energy (see services/energy.ts) plus soft feature limits below.
 * Plus = one exam; Pro/Org = all exams, no ads, unlimited energy.
 */
export const PLAN_LIMITS: Record<PlanId, Record<FeatureKey, Limit>> = {
  free: {
    simulation_short: null, // gated by energy
    simulation_all: 1, // lifetime trial (tracked in energy store); then energy
    practice_questions: null, // energy
    focus_practice: null, // energy
    mistakes_retry: null,
    interview_coach: 5, // preview sessions
    personality_analysis: 1, // one preview analysis
    simulation_full_trial: 1,
  },
  plus: {
    simulation_short: null,
    simulation_all: null,
    practice_questions: null,
    focus_practice: null,
    mistakes_retry: null,
    interview_coach: null,
    personality_analysis: null,
    simulation_full_trial: null,
  },
  pro: {
    simulation_short: null,
    simulation_all: null,
    practice_questions: null,
    focus_practice: null,
    mistakes_retry: null,
    interview_coach: null,
    personality_analysis: null,
    simulation_full_trial: null,
  },
  org: {
    simulation_short: null,
    simulation_all: null,
    practice_questions: null,
    focus_practice: null,
    mistakes_retry: null,
    interview_coach: null,
    personality_analysis: null,
    simulation_full_trial: null,
  },
};

export const PLAN_RANK: Record<PlanId, number> = {
  free: 0,
  plus: 1,
  pro: 2,
  org: 3,
};

/** Freemium is ON unless explicitly disabled with VITE_PAYWALL=off. */
export const paywallEnabled = (): boolean => {
  try {
    const v = String(import.meta.env?.VITE_PAYWALL ?? 'on').toLowerCase();
    return v !== 'off' && v !== '0' && v !== 'false';
  } catch {
    return true;
  }
};

const LICENSE_KEY = 'pp.license.v1';
const USAGE_KEY = 'pp.usage.v1';
/** Allow offline use for this long after the last successful license check. */
export const OFFLINE_GRACE_MS = 7 * 24 * 60 * 60 * 1000;

/** Normalize legacy "pass" → plus. */
export function normalizePlanId(raw: string | null | undefined): PlanId {
  if (raw === 'pass' || raw === 'plus') return 'plus';
  if (raw === 'pro' || raw === 'org' || raw === 'free') return raw;
  return 'free';
}

// ---------- License (written by services/license.ts after online validation) ----------
export function getLicense(): License | null {
  try {
    const raw = localStorage.getItem(LICENSE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as License & { plan: string };
    return { ...parsed, plan: normalizePlanId(parsed.plan) };
  } catch {
    return null;
  }
}

export function saveLicense(license: License | null): void {
  try {
    if (license) localStorage.setItem(LICENSE_KEY, JSON.stringify(license));
    else localStorage.removeItem(LICENSE_KEY);
  } catch {
    /* storage disabled: user stays on free */
  }
}

/** Pure: which plan does this license give right now, for this exam? */
export function planFromLicense(license: License | null, now = Date.now(), examId?: ExamId): PlanId {
  if (!license) return 'free';
  if (Date.parse(license.validUntil) < now) return 'free';
  if (now - license.checkedAt > OFFLINE_GRACE_MS) return 'free';
  const plan = normalizePlanId(license.plan);
  if (plan === 'pro' || plan === 'org') return plan;
  // Plus / legacy pass: scoped to one exam when examId is set on the license.
  if (license.examId && examId && license.examId !== examId) return 'free';
  return plan === 'plus' ? 'plus' : 'free';
}

export const currentPlan = (examId: ExamId = currentExam().id): PlanId => {
  if (!paywallEnabled()) return 'pro';
  const local = planFromLicense(getLicense(), Date.now(), examId);
  const cloudRaw = getCachedCloudPlan();
  if (cloudRaw === null) return local;
  const cloud = normalizePlanId(cloudRaw);
  return PLAN_RANK[cloud] >= PLAN_RANK[local] ? cloud : local;
};

/** Ads only for free users when the paywall is on. Org/Plus/Pro never see ads. */
export function adsAllowed(examId: ExamId = currentExam().id): boolean {
  if (!paywallEnabled()) return false;
  return currentPlan(examId) === 'free';
}

/**
 * Pure: which exam a purchased product is for, from the provider's product / variant names.
 */
export function examFromProductName(...names: (string | null | undefined)[]): ExamId | undefined {
  const text = names.filter(Boolean).join(' ').toLowerCase();
  if (!text) return undefined;
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const has = (name: string) => new RegExp(`(^|[^\\p{L}])${escape(name.toLowerCase())}($|[^\\p{L}])`, 'u').test(text);
  return EXAMS.find((e) => [e.id, e.nameShort, e.name].some(has))?.id;
}

export type ParsedProduct = {
  plan: PlanId | 'energy';
  examId?: ExamId;
  energy?: number;
  seats?: number;
};

/** Map Lemon product / variant names → plan (+ energy/seats). */
export function planFromProductName(...names: (string | null | undefined)[]): ParsedProduct {
  const text = names.filter(Boolean).join(' ').toLowerCase();
  if (!text) return { plan: 'plus', examId: examFromProductName(...names) };

  if (/\borg\b|\bteam\b|ארגון|מוסד/.test(text)) {
    const seatsMatch = text.match(/\b(10|25|50)\b/);
    return { plan: 'org', seats: seatsMatch ? Number(seatsMatch[1]) : 10 };
  }
  if (/\benergy\b|אנרגיה|חיים/.test(text)) {
    if (/\b100\b|\blarge\b|גדול/.test(text)) return { plan: 'energy', energy: 100 };
    if (/\b40\b|\bmedium\b|בינוני/.test(text)) return { plan: 'energy', energy: 40 };
    return { plan: 'energy', energy: 15 };
  }
  if (/\bpro\b|\bbundle\b|כל המבחנים|all.?exams/.test(text)) {
    return { plan: 'pro' };
  }
  return { plan: 'plus', examId: examFromProductName(...names) };
}

/** Checkout link for an exam's one-time pass: its own link if configured, else the shared one. */
export function checkoutUrlFor(
  examId: ExamId,
  env: Record<string, string | undefined> = ((): Record<string, string | undefined> => {
    try {
      return (import.meta.env ?? {}) as Record<string, string | undefined>;
    } catch {
      return {};
    }
  })(),
): string | undefined {
  return env[`VITE_CHECKOUT_URL_${examId.toUpperCase()}`] || env.VITE_CHECKOUT_URL || undefined;
}

// ---------- Daily usage ----------
type Usage = { day: string; counts: Partial<Record<FeatureKey, number>> };
const today = () => new Date().toISOString().slice(0, 10);

function readUsage(): Usage {
  try {
    const u = JSON.parse(localStorage.getItem(USAGE_KEY) ?? 'null') as Usage | null;
    return u && u.day === today() ? u : { day: today(), counts: {} };
  } catch {
    return { day: today(), counts: {} };
  }
}

/** Pure decision, exported for tests. */
export function decide(limit: Limit, used: number, amount = 1): Access {
  if (limit === null) return { allowed: true, remaining: null };
  if (limit === 0) return { allowed: false, reason: 'locked' };
  const remaining = limit - used;
  return remaining >= amount ? { allowed: true, remaining: remaining - amount } : { allowed: false, reason: 'daily_limit' };
}

export function checkAccess(feature: FeatureKey, amount = 1): Access {
  return decide(PLAN_LIMITS[currentPlan()][feature], readUsage().counts[feature] ?? 0, amount);
}

export function recordUsage(feature: FeatureKey, amount = 1): void {
  const u = readUsage();
  u.counts[feature] = (u.counts[feature] ?? 0) + amount;
  try {
    localStorage.setItem(USAGE_KEY, JSON.stringify(u));
  } catch {
    /* ignore */
  }
}

/** Which feature (and how many units) a quiz plan consumes. */
export function featureForPlan(plan: QuizPlan): { feature: FeatureKey; amount: number } {
  const questions = plan.blocks.reduce((n, b) => n + b.questions.length, 0);
  switch (plan.mode) {
    case 'simulation':
      return { feature: plan.simulationId === 'short' ? 'simulation_short' : 'simulation_all', amount: 1 };
    case 'focus':
      return { feature: 'focus_practice', amount: 1 };
    case 'mistakes':
      return { feature: 'mistakes_retry', amount: 1 };
    default:
      return { feature: 'practice_questions', amount: questions };
  }
}
