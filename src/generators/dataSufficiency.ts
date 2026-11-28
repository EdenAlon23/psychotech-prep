import type { Question } from '../models/question';
import { pick, randInt, type Rng } from '../utils/random';

/**
 * GMAT-style Data Sufficiency. The five answer choices are fixed; each template knows which statements
 * suffice, so the key is computed, not written by hand.
 */
const CHOICES = [
  'Statement (1) ALONE is sufficient, but statement (2) alone is not.',
  'Statement (2) ALONE is sufficient, but statement (1) alone is not.',
  'BOTH statements TOGETHER are sufficient, but NEITHER alone is.',
  'EACH statement ALONE is sufficient.',
  'Statements (1) and (2) TOGETHER are NOT sufficient.',
];
type Key = 0 | 1 | 2 | 3 | 4;
interface Spec { subtype: string; q: string; s1: string; s2: string; key: Key; why: string; difficulty: 1 | 2 | 3 }

const templates: ((rng: Rng) => Spec)[] = [
  (rng) => { const a = randInt(rng, 2, 9), s = randInt(rng, 10, 30);
    return { subtype: 'Algebra', difficulty: 1, key: 0, q: 'What is the value of x?', s1: `${a}x + 4 = ${a * s + 4}`, s2: `x² = ${s * s}`,
      why: `(1) gives one value x = ${s}. (2) allows x = ${s} or x = −${s}, so it is not sufficient.` }; },
  (rng) => { const x = randInt(rng, 3, 12), y = randInt(rng, 2, 9);
    return { subtype: 'Systems', difficulty: 2, key: 2, q: 'What is the value of x?', s1: `x + y = ${x + y}`, s2: `x − y = ${x - y}`,
      why: 'Each statement has two unknowns. Together they form two independent equations, which give a unique x.' }; },
  (rng) => { const n = pick(rng, [12, 18, 20, 30]);
    return { subtype: 'Number properties', difficulty: 2, key: 1, q: 'Is the positive integer n even?', s1: `n is a multiple of 3`, s2: `n is a multiple of ${pick(rng, [4, 6, 10])}`,
      why: `Multiples of 3 can be odd (9) or even (${n}). Every multiple of an even number is even, so (2) alone answers "yes".` }; },
  (rng) => { const p = pick(rng, [20, 25, 40]);
    return { subtype: 'Percents', difficulty: 2, key: 4, q: 'How many employees does company X have?', s1: `${p}% of the employees work remotely.`, s2: 'The number of remote employees grew by 10 this year.',
      why: 'Neither statement nor both together give an actual count — only a percentage and a change.' }; },
  (rng) => { const r = randInt(rng, 2, 8);
    return { subtype: 'Geometry', difficulty: 1, key: 3, q: 'What is the area of circle C?', s1: `The radius of C is ${r}.`, s2: `The circumference of C is ${2 * r}π.`,
      why: 'Each statement fixes the radius, and the radius fixes the area.' }; },
  (rng) => { const avg = randInt(rng, 60, 90);
    return { subtype: 'Statistics', difficulty: 3, key: 1, q: 'What is the sum of the five numbers in set S?', s1: `The median of S is ${avg}.`, s2: `The mean of S is ${avg}.`,
      why: `The mean fixes the sum (5 × ${avg} = ${5 * avg}). The median says nothing about the sum.` }; },
  (rng) => { const a = randInt(rng, 2, 9), b = randInt(rng, 2, 9);
    return { subtype: 'Algebra', difficulty: 2, key: 2, q: 'What is x + y?', s1: `${a}x = ${a * b}`, s2: `${a}y = ${a * (b + 3)}`,
      why: `(1) gives x = ${b} only. (2) gives y = ${b + 3} only. Together: x + y = ${b + b + 3}.` }; },
  (rng) => { randInt(rng, 3, 12);
    return { subtype: 'Algebra', difficulty: 2, key: 2, q: `Is k greater than 7?`, s1: `k is an integer between 5 and 10 inclusive.`, s2: `k is prime.`,
      why: `Together: primes between 5 and 10 are only 5 and 7, so k is not greater than 7 (always no).` }; },
  (rng) => { const p = randInt(rng, 10, 40);
    return { subtype: 'Percents', difficulty: 2, key: 0, q: 'What was the original price?', s1: `After a ${p}% discount, the price is $${100 - p}.`, s2: 'The store applies discounts only on weekends.',
      why: `(1) fixes original price at $100. (2) is irrelevant.` }; },
  (rng) => { const r = randInt(rng, 3, 11), h = randInt(rng, 4, 14);
    return { subtype: 'Geometry', difficulty: 2, key: 2, q: 'What is the area of the rectangle?', s1: `The rectangle's length is ${r + h}.`, s2: `The rectangle's width is ${r}.`,
      why: `Each alone gives one dimension in terms of unknown totals; together length × width = ${r + h} × ${r}.` }; },
  (rng) => { randInt(rng, 50, 200);
    return { subtype: 'Number properties', difficulty: 3, key: 4, q: 'How many integers between 1 and 100 are divisible by n?', s1: `n is a positive factor of 100.`, s2: `n is greater than 10.`,
      why: `Many factors of 100 are >10 (20, 25, 50 …) so the count changes; together still not a unique count without n.` }; },
  (rng) => { const t = randInt(rng, 2, 6);
    return { subtype: 'Rates & work', difficulty: 3, key: 2, q: 'How long will the job take if both work together?', s1: `Worker A alone takes ${t} hours.`, s2: `Worker B alone takes ${t + 2} hours.`,
      why: `Need both rates: 1/${t} + 1/${t + 2} gives the combined rate.` }; },
  (rng) => { const x = randInt(rng, 4, 15), y = randInt(rng, 2, x - 1);
    return { subtype: 'Systems', difficulty: 3, key: 2, q: 'What is x − y?', s1: `x = ${x}`, s2: `y = ${y}`,
      why: `(1) fixes x only. (2) fixes y only. Together the difference is ${x - y}.` }; },
  (rng) => { const m = randInt(rng, 10, 30);
    return { subtype: 'Statistics', difficulty: 2, key: 4, q: 'What is the median of the set?', s1: `The smallest value is ${m - 5}.`, s2: `The largest value is ${m + 5}.`,
      why: `Min and max still leave many possible medians for the interior values.` }; },
  (rng) => { const a = randInt(rng, 2, 7), b = randInt(rng, 8, 20);
    return { subtype: 'Algebra', difficulty: 3, key: 2, q: 'Is a < b?', s1: `a = ${a}`, s2: `b = ${b}`,
      why: `Each value is known only with both statements; then a < b is ${a < b}.` }; },
  (rng) => { const c = randInt(rng, 100, 400), cost = c - randInt(rng, 20, 80);
    return { subtype: 'Percents', difficulty: 3, key: 2, q: 'What is the profit margin?', s1: `Revenue is $${c}.`, s2: `Cost is $${cost}.`,
      why: `Margin needs both revenue and cost: (${c}−${cost})/${c}.` }; },
  (rng) => { const w = randInt(rng, 40, 90);
    return { subtype: 'Geometry', difficulty: 3, key: 2, q: 'What is the perimeter of the rectangle?', s1: `The width is ${w}.`, s2: `The length is twice the width.`,
      why: `(1) gives width ${w}; (2) gives length ${2 * w}; together the perimeter is 2(w + 2w).` }; },
];

export function generateDataSufficiency(rng: Rng, id: string): Question {
  const spec = pick(rng, templates)(rng);
  return {
    id, section: 'dataSufficiency', subtype: spec.subtype, difficulty: spec.difficulty, dir: 'ltr',
    prompt: `${spec.q}\n(1) ${spec.s1}\n(2) ${spec.s2}`,
    choices: CHOICES.map((text) => ({ text })), answerIndex: spec.key,
    explanation: spec.why,
  };
}
