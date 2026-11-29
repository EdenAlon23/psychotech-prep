import { EXAMS, isExamId, type ExamId } from '../data/exams';
import { examById, getProfile, saveProfile, type Profile } from './profile';

/**
 * Multi-exam prep tracks: a learner can prepare for several exams at once and switch
 * the active one without losing per-exam goals (date, target, level).
 */
export interface ExamTrack {
  examId: ExamId;
  testDate: string;
  target: number | null;
  minutesPerDay: number;
  level: 1 | 2 | 3;
  employer?: string;
  provider?: string;
  role?: string;
  addedAt: number;
}

const TRACKS_KEY = 'pp.examTracks.v1';

function readTracks(): ExamTrack[] {
  try {
    const raw = localStorage.getItem(TRACKS_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as ExamTrack[];
    return list.filter((t) => isExamId(t.examId));
  } catch {
    return [];
  }
}

function tracksEqual(a: ExamTrack[], b: ExamTrack[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

/**
 * Persist tracks and notify listeners. Event is deferred so callers that run during
 * React render (e.g. listExamTracks in JSX) never trigger setState mid-render (#301).
 */
function writeTracks(tracks: ExamTrack[], forceNotify = false): void {
  const prev = readTracks();
  const changed = !tracksEqual(prev, tracks);
  if (changed) {
    localStorage.setItem(TRACKS_KEY, JSON.stringify(tracks));
  }
  if (!changed && !forceNotify) return;
  queueMicrotask(() => {
    window.dispatchEvent(new Event('pp:tracks'));
  });
}

/** Ensure the active profile exam is always present in tracks. */
export function syncTracksFromProfile(): ExamTrack[] {
  const profile = getProfile();
  let tracks = readTracks();
  if (!profile) return tracks;

  const i = tracks.findIndex((t) => t.examId === profile.examId);
  const fromProfile: ExamTrack = {
    examId: profile.examId,
    testDate: profile.testDate,
    target: profile.target,
    minutesPerDay: profile.minutesPerDay,
    level: profile.level,
    employer: profile.employer,
    provider: profile.provider,
    role: profile.role,
    addedAt: profile.createdAt,
  };
  if (i >= 0) {
    tracks = tracks.map((t, idx) =>
      idx === i ? { ...t, ...fromProfile, addedAt: t.addedAt } : t,
    );
  } else {
    tracks = [fromProfile, ...tracks];
  }
  writeTracks(tracks);
  return tracks;
}

/** Read stored tracks without syncing or dispatching (safe during event handlers). */
export function peekExamTracks(): ExamTrack[] {
  return readTracks();
}

export function listExamTracks(): ExamTrack[] {
  const tracks = syncTracksFromProfile();
  return tracks.length ? tracks : [];
}

export function addExamTrack(examId: ExamId, seed?: Partial<ExamTrack>): ExamTrack[] {
  const tracks = listExamTracks();
  if (tracks.some((t) => t.examId === examId)) return tracks;
  const exam = examById(examId);
  const next: ExamTrack = {
    examId,
    testDate: seed?.testDate ?? '',
    target: seed?.target ?? null,
    minutesPerDay: seed?.minutesPerDay ?? 30,
    level: seed?.level ?? 2,
    employer: seed?.employer,
    provider: seed?.provider,
    role: seed?.role,
    addedAt: Date.now(),
  };
  // Default target mid-scale when adding a new track.
  if (next.target == null) {
    next.target = Math.round((exam.score.min + exam.score.max) * 0.6 / exam.score.step) * exam.score.step;
  }
  const out = [...tracks, next];
  writeTracks(out);
  return out;
}

export function removeExamTrack(examId: ExamId): ExamTrack[] {
  const profile = getProfile();
  if (profile?.examId === examId) {
    // Cannot remove the active exam — switch first.
    return listExamTracks();
  }
  const out = listExamTracks().filter((t) => t.examId !== examId);
  writeTracks(out);
  return out;
}

export function updateExamTrack(examId: ExamId, patch: Partial<ExamTrack>): ExamTrack[] {
  const out = listExamTracks().map((t) => (t.examId === examId ? { ...t, ...patch, examId: t.examId } : t));
  writeTracks(out);
  const profile = getProfile();
  if (profile?.examId === examId) {
    const t = out.find((x) => x.examId === examId)!;
    const next: Profile = {
      ...profile,
      testDate: t.testDate,
      target: t.target,
      minutesPerDay: t.minutesPerDay,
      level: t.level,
      employer: t.employer,
      provider: t.provider,
      role: t.role,
    };
    saveProfile(next);
  }
  return out;
}

/** Switch active prep to an existing or new track. */
export function activateExamTrack(examId: ExamId): Profile {
  addExamTrack(examId);
  const track = listExamTracks().find((t) => t.examId === examId)!;
  const prev = getProfile();
  const next: Profile = {
    examId,
    testDate: track.testDate,
    target: track.target,
    minutesPerDay: track.minutesPerDay,
    level: track.level,
    employer: track.employer,
    provider: track.provider,
    role: track.role,
    createdAt: prev?.createdAt ?? track.addedAt,
  };
  saveProfile(next);
  return next;
}

export function availableExamsToAdd(): ExamId[] {
  const have = new Set(listExamTracks().map((t) => t.examId));
  return EXAMS.map((e) => e.id).filter((id) => !have.has(id));
}
