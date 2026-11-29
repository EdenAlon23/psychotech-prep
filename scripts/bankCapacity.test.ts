import assert from 'node:assert/strict';
import { EXAMS } from '../src/data/exams';
import { SECTIONS } from '../src/data/sections';
import { BANK_MIN_PER_DIFFICULTY, questionFingerprint, uniqueCountByDifficulty } from '../src/services/questionBank';
import { buildQuestions, examSimulationPlan } from '../src/services/questionEngine';
import type { Difficulty, SectionId } from '../src/models/question';

const DIFFICULTIES: Difficulty[] = [1, 2, 3];

let failures = 0;
for (const meta of SECTIONS) {
  const section = meta.id as SectionId;
  const counts = uniqueCountByDifficulty(section, 9001);
  for (const d of DIFFICULTIES) {
    if (counts[d] < BANK_MIN_PER_DIFFICULTY) {
      failures++;
      console.error(`${section} difficulty ${d}: ${counts[d]} unique (need ${BANK_MIN_PER_DIFFICULTY})`);
    }
  }
  console.log(section, counts);
}

console.log('\n=== Per exam chapter (≥100 unique / difficulty) ===');
for (const exam of EXAMS) {
  for (const { section } of exam.sections) {
    const counts = uniqueCountByDifficulty(section, 4242 + exam.id.length * 97);
    for (const d of DIFFICULTIES) {
      if (counts[d] < BANK_MIN_PER_DIFFICULTY) {
        failures++;
        console.error(`${exam.id}/${section} d${d}: ${counts[d]} unique`);
      }
    }
  }
  console.log(exam.id, 'chapters OK:', exam.sections.map((s) => s.section).join(', '));
}

console.log('\n=== Quiz draws have no internal repeats ===');
for (const exam of EXAMS) {
  const plan = examSimulationPlan(exam, []);
  for (const block of plan.blocks) {
    const fps = block.questions.map(questionFingerprint);
    assert.equal(new Set(fps).size, fps.length, `${exam.id}/${block.section} has duplicate fingerprints`);
  }
  // Practice-sized draw: 40 unique
  for (const { section } of exam.sections) {
    const qs = buildQuestions(section, 40, { seed: 11 });
    const fps = qs.map(questionFingerprint);
    assert.equal(qs.length, 40, `${exam.id}/${section} short draw: ${qs.length}`);
    assert.equal(new Set(fps).size, fps.length, `${exam.id}/${section} practice duplicates`);
  }
}

if (failures > 0) {
  console.error(`bank capacity failures: ${failures}`);
  process.exit(1);
}
console.log(`bank capacity OK for all ${SECTIONS.length} sections × 3 difficulties and ${EXAMS.length} exams (≥${BANK_MIN_PER_DIFFICULTY} unique each, no quiz repeats)`);
