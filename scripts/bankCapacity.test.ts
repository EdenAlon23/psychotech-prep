import { SECTIONS } from '../src/data/sections';
import { BANK_MIN_PER_DIFFICULTY, uniqueCountByDifficulty } from '../src/services/questionBank';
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

if (failures > 0) {
  console.error(`bank capacity failures: ${failures}`);
  process.exit(1);
}
console.log(`bank capacity OK for all ${SECTIONS.length} sections × 3 difficulties (≥${BANK_MIN_PER_DIFFICULTY} unique each)`);