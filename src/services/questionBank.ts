import { analogyQuestions } from '../data/analogies';
import { analogiesExpandedQuestions } from '../data/analogiesExpanded';
import { hebrewQuestions } from '../data/hebrew';
import { hebrewExpandedQuestions } from '../data/hebrewExpanded';
import { vocabQuestions } from '../data/vocabulary';
import { logicQuestions } from '../data/logic';
import { logicExpandedQuestions } from '../data/logicExpanded';
import { englishQuestions } from '../data/english';
import { englishExpandedQuestions } from '../data/englishExpanded';
import { generateAttention } from '../generators/attention';
import { generateFigure } from '../generators/figures';
import { generateInstructions } from '../generators/instructions';
import { generateMath } from '../generators/math';
import { generateDataSufficiency } from '../generators/dataSufficiency';
import { generateQuantEn } from '../generators/quantEn';
import { generateNumberSeries } from '../generators/numberSeries';
import type { Difficulty, Question, SectionId } from '../models/question';
import { createRng, type Rng } from '../utils/random';

export const BANK_MIN_PER_DIFFICULTY = 100;

export function questionFingerprint(q: Question): string {
  const choicePart = q.choices
    .map((c) => c.text ?? (c.figure ? JSON.stringify(c.figure) : ''))
    .join('\x1f');
  const stem = q.codeBlock ? `${q.prompt}\x1e${q.codeBlock}` : q.prompt;
  const fig = q.figure ? JSON.stringify(q.figure) : '';
  return `${q.subtype}\x1f${stem}\x1f${fig}\x1f${choicePart}`;
}

export type Generator = (rng: Rng, id: string) => Question;

export const GENERATORS: Partial<Record<SectionId, Generator>> = {
  instructions: generateInstructions,
  numberSeries: generateNumberSeries,
  math: generateMath,
  figures: generateFigure,
  attention: generateAttention,
  quantEn: generateQuantEn,
  dataSufficiency: generateDataSufficiency,
};

export const BANK_QUESTIONS: Partial<Record<SectionId, Question[]>> = {
  analogies: [...analogyQuestions, ...analogiesExpandedQuestions],
  logic: [...logicQuestions, ...logicExpandedQuestions],
  hebrew: [...hebrewQuestions, ...vocabQuestions, ...hebrewExpandedQuestions],
  english: [...englishQuestions, ...englishExpandedQuestions],
};

export const isGeneratedSection = (section: SectionId): boolean => section in GENERATORS;

export function bankQuestionsFor(section: SectionId): Question[] {
  return BANK_QUESTIONS[section] ?? [];
}

const DEFAULT_MAX_ATTEMPTS = 250_000;

/** Sample until `target` unique fingerprints at `difficulty`, or cap attempts. */
export function sampleUniqueAtDifficulty(
  section: SectionId,
  difficulty: Difficulty,
  target: number,
  seed: number,
  maxAttempts = DEFAULT_MAX_ATTEMPTS,
): { questions: Question[]; fingerprints: Set<string> } {
  const gen = GENERATORS[section];
  const fingerprints = new Set<string>();
  const questions: Question[] = [];
  if (!gen) {
    for (const q of bankQuestionsFor(section)) {
      if (q.difficulty !== difficulty) continue;
      const fp = questionFingerprint(q);
      if (fingerprints.has(fp)) continue;
      fingerprints.add(fp);
      questions.push(q);
      if (fingerprints.size >= target) break;
    }
    return { questions, fingerprints };
  }
  const rng = createRng(seed);
  for (let i = 0; i < maxAttempts && fingerprints.size < target; i++) {
    const q = gen(rng, `${section}-cap-${seed}-${i}`);
    if (q.difficulty !== difficulty) continue;
    const fp = questionFingerprint(q);
    if (fingerprints.has(fp)) continue;
    fingerprints.add(fp);
    questions.push(q);
  }
  return { questions, fingerprints };
}

export function uniqueCountByDifficulty(
  section: SectionId,
  seed = 42,
  maxAttempts = DEFAULT_MAX_ATTEMPTS,
): Record<Difficulty, number> {
  const out: Record<Difficulty, number> = { 1: 0, 2: 0, 3: 0 };
  for (const d of [1, 2, 3] as const) {
    const { fingerprints } = sampleUniqueAtDifficulty(section, d, BANK_MIN_PER_DIFFICULTY, seed + d * 31_337, maxAttempts);
    out[d] = fingerprints.size;
  }
  return out;
}