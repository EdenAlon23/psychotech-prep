import type { ExamId } from '../data/exams';

/**
 * Commercial plans.
 * - free: ads + daily energy
 * - plus: one exam, no ads (legacy license plan "pass" maps here)
 * - pro: all exams, no ads
 * - org: seat membership, all exams, no ads
 */
export type PlanId = 'free' | 'plus' | 'pro' | 'org';

/** Legacy one-exam pass keys still use this in storage; treated as plus. */
export type LegacyPlanId = PlanId | 'pass';

/** once = temporary exam pass; lifetime = permanent one-time purchase. */
export type BillingInterval = 'month' | 'year' | 'once' | 'lifetime';

/** Every paywall / energy point in the app, in one list. */
export type FeatureKey =
  | 'simulation_short'
  | 'simulation_all'
  | 'practice_questions'
  | 'focus_practice'
  | 'mistakes_retry'
  | 'interview_coach'
  | 'personality_analysis'
  | 'simulation_full_trial';

/** null = unlimited, 0 = locked, n = daily/lifetime limit. */
export type Limit = number | null;

export interface License {
  key: string;
  plan: PlanId;
  /** ISO date; access ends here. */
  validUntil: string;
  /** Last successful online check (ms). Offline use is allowed for a grace period after it. */
  checkedAt: number;
  /** The exam this plus/pass was bought for. Missing = all exams (legacy / pro / org). */
  examId?: ExamId;
  billing?: BillingInterval;
}

export type Access =
  | { allowed: true; remaining: number | null }
  | { allowed: false; reason: 'locked' | 'daily_limit' | 'no_energy' };
