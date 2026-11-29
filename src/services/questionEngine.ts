import type { ExamDef } from '../data/exams';
import { currentExam, examSections, getProfile, sectionAbility, targetDifficulty } from './profile';
import { sectionText, tr } from '../i18n';
import type { Attempt, QuizBlock, QuizPlan } from '../models/attempt';
import type { Question, SectionId } from '../models/question';
import { SECTION_BY_ID, SIMULATIONS } from '../data/sections';
import { createRng, randomSeed, shuffle, type Rng } from '../utils/random';
import { subtypeStats } from './analytics';
import {
  BANK_QUESTIONS,
  GENERATORS,
  bankQuestionsFor,
  isGeneratedSection,
  questionFingerprint,
} from './questionBank';

/** Strategy per section: procedural generators (infinite, always-correct keys)
 * or curated banks (language content can't be generated reliably).
 * Adding a section = adding one entry in questionBank.ts (Open/Closed).
 */
type Generator = (rng: Rng, id: string) => Question;

const GENERATOR_MAP: Partial<Record<SectionId, Generator>> = GENERATORS;
const BANKS: Partial<Record<SectionId, Question[]>> = BANK_QUESTIONS;

export const isGenerated = (section: SectionId): boolean => isGeneratedSection(section);

/** Subtypes available per section (for practice filters). Generated ones are sampled once. */
export function subtypesOf(section: SectionId): string[] {
  const bank = BANKS[section];
  if (bank) return [...new Set(bank.map((q) => q.subtype))];
  const gen = GENERATOR_MAP[section]!;
  const rng = createRng(12345);
  const set = new Set<string>();
  for (let i = 0; i < 300; i++) set.add(gen(rng, 'probe').subtype);
  return [...set];
}

export const bankSize = (section: SectionId): number | null => BANKS[section]?.length ?? null;

/** Stable seed so each exam draws a different slice of the generated space. */
export function examSectionSeed(examId: string, section: SectionId, salt = 0): number {
  let h = 2166136261 >>> 0;
  const s = `${examId}\0${section}\0${salt}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1;
}

interface BuildOptions {
  subtypes?: string[];
  /** Ids answered before – unseen bank questions are preferred. */
  seenIds?: Set<string>;
  /** Content fingerprints already seen (banks + generators) – prefer fresh items. */
  seenFingerprints?: Set<string>;
  seed?: number;
  /** Adaptive: prefer questions of this difficulty (bank items ±1 are used to fill). */
  difficulty?: 1 | 2 | 3;
}

export function buildQuestions(section: SectionId, count: number, opts: BuildOptions = {}): Question[] {
  const rng = createRng(opts.seed ?? randomSeed());
  const filterOk = (q: Question) => !opts.subtypes?.length || opts.subtypes.includes(q.subtype);
  const seenFp = opts.seenFingerprints ?? new Set<string>();
  const gen = GENERATOR_MAP[section];
  if (gen) {
    const out: Question[] = [];
    const used = new Set<string>();
    const runId = Math.floor(rng() * 1e9).toString(36);
    const maxTries = Math.max(count * 250, 500);
    for (let i = 0; out.length < count && i < maxTries; i++) {
      const q = gen(rng, `${section}-${runId}-${i}`);
      // Adaptive: accept off-target difficulty only after many tries, so rare levels never stall generation.
      const onTarget = !opts.difficulty || Math.abs(q.difficulty - opts.difficulty) <= (i < count * 40 ? 0 : 1);
      if (!filterOk(q) || !onTarget) continue;
      const fp = questionFingerprint(q);
      if (used.has(fp)) continue;
      // Prefer never-seen content; allow repeats only after exhausting fresh draws.
      if (seenFp.has(fp) && i < count * 120) continue;
      used.add(fp);
      out.push(q);
    }
    return out;
  }
  const all = bankQuestionsFor(section).filter(filterOk);
  let bank = all;
  if (opts.difficulty) {
    const target = opts.difficulty;
    const exact = all.filter((q) => q.difficulty === target);
    const near = all.filter((q) => Math.abs(q.difficulty - target) === 1);
    const rest = all.filter((q) => Math.abs(q.difficulty - target) > 1);
    bank = [...shuffle(rng, exact), ...shuffle(rng, near), ...shuffle(rng, rest)];
  } else {
    bank = shuffle(rng, all);
  }
  const seen = opts.seenIds ?? new Set<string>();
  const freshFp = (q: Question) => !seenFp.has(questionFingerprint(q));
  // Unseen ids + unseen fingerprints first – maximises exposure to new items.
  const preferred = bank.filter((q) => !seen.has(q.id) && freshFp(q));
  const idOnly = bank.filter((q) => !seen.has(q.id) && !freshFp(q));
  const rest = bank.filter((q) => seen.has(q.id));
  const ordered = opts.difficulty
    ? [...preferred, ...idOnly, ...rest]
    : [...shuffle(rng, preferred), ...shuffle(rng, idOnly), ...shuffle(rng, rest)];
  const picked: Question[] = [];
  const used = new Set<string>();
  for (const q of ordered) {
    if (picked.length >= count) break;
    const fp = questionFingerprint(q);
    if (used.has(fp)) continue;
    used.add(fp);
    picked.push(q);
  }
  // Keep reading-comprehension questions of the same passage adjacent.
  return picked.sort((a, b) => Number(Boolean(a.passage)) - Number(Boolean(b.passage)) || (a.passage ?? '').localeCompare(b.passage ?? ''));
}

export const seenIdsFrom = (attempts: Attempt[]): Set<string> => new Set(attempts.flatMap((a) => a.answers.map((x) => x.questionId)));

export function seenFingerprintsFrom(attempts: Attempt[]): Set<string> {
  const set = new Set<string>();
  for (const a of attempts) {
    for (const q of a.questions) set.add(questionFingerprint(q));
  }
  return set;
}

function historyOpts(attempts: Attempt[]): Pick<BuildOptions, 'seenIds' | 'seenFingerprints'> {
  return { seenIds: seenIdsFrom(attempts), seenFingerprints: seenFingerprintsFrom(attempts) };
}

export function practicePlan(section: SectionId, count: number, subtypes: string[], attempts: Attempt[], timed: boolean, adaptive = true): QuizPlan {
  const meta = { ...SECTION_BY_ID[section], ...sectionText(SECTION_BY_ID[section]) };
  const difficulty = adaptive ? targetDifficulty(sectionAbility(attempts, section, getProfile()?.level ?? 2).ability) : undefined;
  return {
    mode: 'practice',
    title: `${tr('תרגול', 'Practice')} – ${meta.title}`,
    immediateFeedback: true,
    blocks: [{
      section, title: meta.title,
      timeLimitSec: timed ? Math.round(count * meta.targetSecPerQuestion) : undefined,
      questions: buildQuestions(section, count, { subtypes, difficulty, ...historyOpts(attempts) }),
    }],
  };
}

/** Full simulation built from the chosen exam's own structure (blocks, counts, minutes). */
export function examSimulationPlan(exam: ExamDef, attempts: Attempt[]): QuizPlan {
  const history = historyOpts(attempts);
  return {
    mode: 'simulation',
    title: exam.simulation.title,
    simulationId: `exam:${exam.id}`,
    immediateFeedback: false,
    blocks: exam.simulation.blocks.map<QuizBlock>((b, i) => ({
      section: b.section,
      title: b.label ?? sectionText(SECTION_BY_ID[b.section]).title,
      timeLimitSec: Math.round(b.minutes * 60),
      questions: buildQuestions(b.section, b.count, {
        ...history,
        seed: examSectionSeed(exam.id, b.section, i + attempts.length * 17),
      }),
    })),
  };
}

export function simulationPlan(simId: string, attempts: Attempt[]): QuizPlan | null {
  const sim = SIMULATIONS.find((s) => s.id === simId);
  if (!sim) return null;
  const history = historyOpts(attempts);
  return {
    mode: 'simulation',
    title: sim.title,
    simulationId: sim.id,
    immediateFeedback: false,
    blocks: sim.blocks.map<QuizBlock>((b, i) => ({
      section: b.section,
      title: SECTION_BY_ID[b.section].title,
      timeLimitSec: b.timeLimitSec,
      questions: buildQuestions(b.section, b.count, {
        ...history,
        seed: examSectionSeed(simId, b.section, i + attempts.length * 13),
      }),
    })),
  };
}

/**
 * Adaptive focus session: allocate questions proportionally to each
 * subtype's weakness score, so the worst topics get the most reps while
 * strong topics still get occasional maintenance questions.
 */
export function focusPlan(attempts: Attempt[], total = 20): QuizPlan {
  // Only the chosen exam's sections: an SAT learner must never get Hebrew items (and vice versa).
  const allowed = new Set(examSections(currentExam()));
  const stats = subtypeStats(attempts).filter((s) => s.total >= 2 && allowed.has(s.section)).sort((a, b) => b.weakness - a.weakness).slice(0, 6);
  const history = historyOpts(attempts);
  const exam = currentExam();
  const blocks: QuizBlock[] = [];
  if (stats.length === 0) {
    // Cold start: a balanced sampler across the exam's sections.
    const sections = [...allowed].slice(0, 5) as SectionId[];
    const per = Math.max(2, Math.round(total / sections.length));
    for (let i = 0; i < sections.length; i++) {
      const s = sections[i];
      blocks.push({
        section: s,
        title: sectionText(SECTION_BY_ID[s]).title,
        questions: buildQuestions(s, per, { ...history, seed: examSectionSeed(exam.id, s, i) }),
      });
    }
  } else {
    const sum = stats.reduce((acc, s) => acc + s.weakness, 0);
    let i = 0;
    for (const s of stats) {
      const n = Math.max(2, Math.round((s.weakness / sum) * total));
      const qs = buildQuestions(s.section, n, {
        subtypes: [s.subtype],
        ...history,
        seed: examSectionSeed(exam.id, s.section, i++),
      });
      if (qs.length) blocks.push({ section: s.section, title: `${sectionText(SECTION_BY_ID[s.section]).title} – ${s.subtype}`, questions: qs });
    }
  }
  return { mode: 'focus', title: tr('תרגול ממוקד חולשות', 'Focused practice: weak spots'), immediateFeedback: true, blocks };
}

export function mistakesPlan(questions: Question[]): QuizPlan {
  return {
    mode: 'mistakes',
    title: tr('חזרה על טעויות', 'Mistakes review'),
    immediateFeedback: true,
    blocks: [{ section: questions[0]?.section ?? 'analogies', title: tr('מחברת טעויות', 'Mistakes notebook'), questions }],
  };
}