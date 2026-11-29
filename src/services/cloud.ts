import type { ExamId } from '../data/exams';
import type { PlanId } from '../models/plan';
import { mergeCloudEnergy } from './energy';
import { currentExam } from './profile';
import { exportAll, importAll } from './storage';

export interface CloudUser {
  id: string;
  email: string;
  displayName: string | null;
}

export interface CloudOrg {
  id: string;
  name: string;
  seatLimit: number;
  validUntil: string;
  inviteCode: string;
}

interface MeResponse {
  user: CloudUser | null;
  plan?: PlanId | 'pass';
  adsAllowed?: boolean;
  energy?: { balance: number; fullSimTrialUsed: boolean } | null;
  org?: CloudOrg | null;
  entitlements?: unknown[];
}

const API = {
  me: (examId?: ExamId) =>
    `/api/auth/me${examId ? `?examId=${encodeURIComponent(examId)}` : ''}`,
  login: '/api/auth/login',
  register: '/api/auth/register',
  logout: '/api/auth/logout',
  progress: '/api/progress',
};

let cachedPlan: PlanId | null = null;
let cachedUser: CloudUser | null = null;
let cachedOrg: CloudOrg | null = null;
let cachedAdsAllowed: boolean | null = null;

export function getCachedCloudPlan(): PlanId | null {
  return cachedPlan;
}

export function getCachedCloudUser(): CloudUser | null {
  return cachedUser;
}

export function getCachedCloudOrg(): CloudOrg | null {
  return cachedOrg;
}

export function getCachedAdsAllowed(): boolean | null {
  return cachedAdsAllowed;
}

async function json<T>(input: RequestInfo, init?: RequestInit): Promise<T | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4000);
  try {
    const res = await fetch(input, {
      ...init,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Refresh session + server entitlement plan for the current exam. */
export async function refreshCloudSession(examId: ExamId = currentExam().id): Promise<MeResponse | null> {
  const data = await json<MeResponse>(API.me(examId));
  if (!data) {
    cachedUser = null;
    cachedPlan = null;
    return null;
  }
  cachedUser = data.user;
  if (!data.user) {
    cachedPlan = null;
    cachedOrg = null;
    cachedAdsAllowed = null;
  } else {
    const raw = data.plan ?? 'free';
    cachedPlan = raw === 'pass' ? 'plus' : raw;
    cachedOrg = data.org ?? null;
    cachedAdsAllowed = data.adsAllowed ?? cachedPlan === 'free';
    mergeCloudEnergy(data.energy);
  }
  return data;
}

export async function cloudLogin(
  email: string,
  password: string,
  website = '',
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await fetch(API.login, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, website }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) return { ok: false, error: data.error ?? 'ההתחברות נכשלה' };
    await refreshCloudSession();
    await pullProgress();
    return { ok: true };
  } catch {
    return { ok: false, error: 'אין חיבור לשרת' };
  }
}

export async function cloudRegister(
  email: string,
  password: string,
  displayName: string,
  website = '',
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await fetch(API.register, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, displayName, website }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) return { ok: false, error: data.error ?? 'ההרשמה נכשלה' };
    await refreshCloudSession();
    await pushProgress();
    return { ok: true };
  } catch {
    return { ok: false, error: 'אין חיבור לשרת' };
  }
}

export async function cloudLogout(): Promise<void> {
  await json(API.logout, { method: 'POST' });
  cachedUser = null;
  cachedPlan = null;
  cachedOrg = null;
  cachedAdsAllowed = null;
}

/** Upload localStorage backup blob to Neon (source of truth when logged in). */
export async function pushProgress(): Promise<boolean> {
  if (!cachedUser) return false;
  try {
    const payload = JSON.parse(exportAll()) as Record<string, unknown>;
    const res = await fetch(API.progress, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payload }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Merge cloud progress into localStorage when present. */
export async function pullProgress(): Promise<boolean> {
  if (!cachedUser) return false;
  try {
    const data = await json<{ payload: { app?: string; data?: Record<string, unknown> } }>(API.progress);
    if (!data?.payload?.app) return false;
    importAll(JSON.stringify(data.payload));
    return true;
  } catch {
    return false;
  }
}
