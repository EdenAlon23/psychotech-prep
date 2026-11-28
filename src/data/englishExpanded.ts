import type { Question } from '../models/question';
import { buildTextBank, type TextItem } from '../utils/questionBuilder';

const SYN = (w: string) => `Choose the word closest in meaning to: "${w}"`;
const COMP = (s: string) => `Choose the word that best completes the sentence:\n${s}`;
const REST = (s: string) => `Which sentence best restates the following?\n${s}`;
const ANA = (s: string) => `Choose the pair with the same relationship as  ${s}`;

/** SAT-style roots: target, correct, distractors × explanation */
const VOCAB: [string, string, string, string, string, string, 1 | 2 | 3][] = [
  ['abate', 'lessen', 'increase', 'abdicate', 'abridge', 'Storm intensity began to abate after midnight.', 2],
  ['arduous', 'difficult', 'quick', 'ardent', 'artful', 'The climb was arduous in the final mile.', 2],
  ['austere', 'severe', 'cheerful', 'astute', 'astral', 'Their austere lifestyle avoided luxury.', 3],
  ['candor', 'honesty', 'candy', 'cannon', 'canvas', 'She spoke with refreshing candor.', 2],
  ['copious', 'abundant', 'copying', 'copper', 'coping', 'Copious notes filled three notebooks.', 2],
  ['deft', 'skillful', 'deaf', 'daft', 'debt', 'Her deft hands repaired the watch.', 2],
  ['diligent', 'hardworking', 'dull', 'distant', 'diluted', 'Diligent study paid off on the exam.', 1],
  ['ebullient', 'enthusiastic', 'evil', 'ebb', 'elder', 'The ebullient crowd cheered for hours.', 3],
  ['fecund', 'fertile', 'feeble', 'feudal', 'fecal', 'The fecund valley produced two harvests.', 3],
  ['garrulous', 'talkative', 'glorious', 'gaseous', 'generous', 'The garrulous neighbor chatted for an hour.', 3],
  ['hackneyed', 'overused', 'hacked', 'hawkish', 'halcyon', 'His hackneyed jokes annoyed the audience.', 3],
  ['imminent', 'about to happen', 'important', 'immune', 'immense', 'A storm was imminent by evening.', 2],
  ['jubilant', 'joyful', 'jumbled', 'juvenile', 'jagged', 'Fans were jubilant after the victory.', 2],
  ['languid', 'sluggish', 'language', 'lanky', 'latent', 'A languid afternoon passed by the river.', 3],
  ['munificent', 'generous', 'municipal', 'mute', 'mundane', 'A munificent donor funded the library.', 3],
  ['nefarious', 'wicked', 'nervous', 'notorious', 'nascent', 'The villain hatched a nefarious plot.', 3],
  ['obdurate', 'stubborn', 'obvious', 'obscure', 'obsolete', 'Obdurate negotiators refused every offer.', 3],
  ['palpable', 'noticeable', 'palatable', 'parallel', 'passive', 'Tension in the room was palpable.', 3],
  ['quell', 'suppress', 'quellous', 'query', 'quota', 'Police tried to quell the disturbance.', 2],
  ['relegate', 'demote', 'relate', 'regale', 'relax', 'Poor sales relegated him to a minor role.', 3],
  ['salient', 'prominent', 'silent', 'saline', 'saliently', 'The salient point came at the end.', 3],
  ['taciturn', 'reserved', 'tacit', 'tactical', 'tart', 'His taciturn manner hid deep thought.', 3],
  ['umbrage', 'offense', 'umbrella', 'umpire', 'umber', 'She took umbrage at the remark.', 3],
  ['verbose', 'wordy', 'verdant', 'vertical', 'verbal', 'A verbose report bored the committee.', 2],
  ['wane', 'decline', 'waneing', 'wince', 'wade', 'Public interest began to wane.', 2],
  ['zealous', 'enthusiastic', 'zealot', 'zenith', 'zesty', 'Zealous volunteers cleaned the park.', 2],
  ['vicarious', 'experienced indirectly', 'vicious', 'victorious', 'vigorous', 'She felt vicarious pride watching her student win.', 3],
  ['voracious', 'insatiable', 'voraciously', 'verbose', 'noxious', 'A voracious reader finished three novels weekly.', 3],
  ['wistful', 'yearning', 'wishful', 'willful', 'whistle', 'A wistful smile crossed her face.', 3],
  ['xenial', 'hospitable', 'xenic', 'zen', 'axial', 'Xenial hosts made guests feel welcome.', 3],
  ['yielding', 'compliant', 'yelling', 'yearly', 'yawning', 'A yielding temperament avoided conflict.', 3],
  ['zany', 'eccentric', 'zinc', 'zone', 'zen', 'His zany outfits made him unforgettable.', 3],
  ['adapt', 'adjust', 'adopt', 'adept', 'admit', 'Species adapt to changing climates.', 1],
  ['brief', 'short', 'broad', 'bright', 'brisk', 'Keep your answer brief.', 1],
  ['cite', 'mention', 'site', 'sight', 'bite', 'Remember to cite your sources.', 1],
  ['deplete', 'use up', 'delete', 'deploy', 'deplore', 'Running sprints will deplete your energy.', 2],
  ['acerbic', 'biting', 'academic', 'accurate', 'accustomed', 'Acerbic criticism left no one unmoved.', 3],
  ['bucolic', 'rural', 'buoyant', 'buried', 'burning', 'Bucolic landscapes dotted the valley.', 3],
  ['cogent', 'convincing', 'cognate', 'coherent', 'coarse', 'She offered a cogent rebuttal.', 3],
  ['didactic', 'instructive', 'dictatorial', 'dialectic', 'digital', 'The didactic tone bored advanced readers.', 3],
  ['effulgent', 'radiant', 'efficient', 'effortless', 'effluent', 'An effulgent sunrise greeted hikers.', 3],
  ['furtive', 'secretive', 'further', 'futile', 'furtively', 'He cast a furtive glance at the door.', 3],
  ['grandiloquent', 'pompous', 'grand', 'grateful', 'granular', 'Grandiloquent speeches impressed few scholars.', 3],
  ['halcyon', 'peaceful', 'harsh', 'hasty', 'halting', 'They recalled halcyon days of childhood.', 3],
  ['inchoate', 'undeveloped', 'inclusive', 'incisive', 'incognito', 'The plan was still inchoate.', 3],
  ['jejune', 'dull', 'jovial', 'judicial', 'jeopardy', 'Critics found the essay jejune.', 3],
];

const completionTemplates: [string, string, string, string, string, string, 1 | 2 | 3][] = [
  [`The researcher remained ___ despite months of failed trials.`, 'persistent', 'frail', 'famous', 'furious', 'Months of failure require persistence.', 1],
  [`Because the evidence was ___, the jury reached a verdict quickly.`, 'overwhelming', 'optional', 'ancient', 'distant', 'Strong evidence speeds decisions.', 1],
  [`The diplomat spoke in ___ terms to avoid offending either side.`, 'cautious', 'clumsy', 'costly', 'certain', 'Diplomats hedge to stay neutral.', 2],
  [`Rather than ___ the mistake, the CEO apologized publicly.`, 'conceal', 'confirm', 'collect', 'convert', '"Rather than" signals the avoided action.', 2],
  [`Her essay was so ___ that readers needed a dictionary beside them.`, 'erudite', 'erratic', 'elastic', 'elderly', 'Needing a dictionary ⇒ advanced vocabulary.', 3],
  [`The rainforest is so ___ that scientists discover new species each year.`, 'biodiverse', 'barren', 'brittle', 'blunt', 'New species yearly ⇒ rich variety.', 2],
  [`After the scandal, trust in the institution became increasingly ___.`, 'fragile', 'fragrant', 'frugal', 'frantic', 'Scandals weaken trust.', 2],
  [`The mentor gave ___ advice: practical steps, not vague inspiration.`, 'actionable', 'ancient', 'anxious', 'ambient', 'Practical steps ⇒ usable guidance.', 3],
];

const signalWords = ['Although', 'Because', 'Despite', 'While', 'Unless', 'Whereas', 'After', 'Before'];

function generatedCompletions(): TextItem[] {
  const items: TextItem[] = [...completionTemplates];
  const nouns = ['report', 'theory', 'budget', 'design', 'policy', 'novel', 'speech', 'model'];
  const adjectives = ['concise', 'obscure', 'rigorous', 'volatile', 'sturdy', 'fragile', 'novel', 'familiar'];
  const verbs = ['prevailed', 'floundered', 'stabilized', 'collapsed', 'recovered', 'stagnated'];
  let k = 0;
  for (const signal of signalWords) {
    for (const noun of nouns) {
      for (const adj of adjectives) {
        const verb = verbs[k % verbs.length];
        const sentence = `${signal} the ${noun} seemed ${adj}, the committee eventually ___ .`;
        items.push([
          sentence.replace('___', '___'),
          verb,
          verbs[(k + 1) % verbs.length],
          verbs[(k + 2) % verbs.length],
          verbs[(k + 3) % verbs.length],
          `Signal "${signal}" frames how the ${noun} relates to the outcome.`,
          signal === 'Although' || signal === 'Whereas' ? 2 : signal === 'Unless' ? 3 : 1,
        ]);
        k++;
        if (items.length >= 140) return items;
      }
    }
  }
  return items;
}

const restTemplates: [string, string, string, string, string, string, 1 | 2 | 3][] = [
  ['"Not until the documents were signed did the merger proceed."', 'The merger moved forward only after signing.', 'The merger proceeded before signing.', 'Signing canceled the merger.', 'The merger needed no documents.', '"Not until X did Y" ⇒ Y after X.', 2],
  ['"Scarcely had the lecture begun when the fire alarm sounded."', 'The alarm rang almost immediately after the lecture started.', 'The lecture lasted an hour before the alarm.', 'The alarm prevented the lecture entirely.', 'The lecture began after the alarm.', '"Scarcely … when" ⇒ immediate sequence.', 3],
  ['"No sooner had she left than it began to rain."', 'Rain started right after she left.', 'She left because of rain.', 'It rained before she left.', 'She stayed because of rain.', '"No sooner … than" ⇒ immediate follow-up.', 3],
];

function generatedRestatements(): TextItem[] {
  const items: TextItem[] = [...restTemplates];
  const bases = [
    ['few', 'many'],
    ['rarely', 'often'],
    ['barely', 'easily'],
    ['hardly', 'clearly'],
  ] as const;
  for (const [weak] of bases) {
    for (let n = 2; n <= 20; n++) {
      const quote = `"${weak.charAt(0).toUpperCase() + weak.slice(1)} ${n} students passed the exam on the first attempt."`;
      items.push([
        quote,
        `Most students did not pass on the first attempt (${weak} = almost none).`,
        `Many students passed on the first try.`,
        `Exactly ${n} students failed.`,
        `Passing was easy for everyone.`,
        `"${weak}" limits the quantity implied.`,
        weak === 'hardly' ? 1 : 2,
      ]);
    }
  }
  const verbs = ['admitted', 'denied', 'conceded', 'revealed', 'withheld'] as const;
  for (let i = 0; i < verbs.length; i++) {
    for (let n = 2; n <= 25; n++) {
      const v = verbs[i];
      const quote = `"Not until ${n} witnesses had testified did the committee ${v} the report."`;
      items.push([
        quote,
        `The committee ${v} the report only after ${n} witnesses testified.`,
        `The committee ${v} the report before any testimony.`,
        `Exactly ${n} witnesses refused to testify.`,
        `The report was ${v} without testimony.`,
        `"Not until X did Y" ⇒ Y happened after X.`,
        n >= 18 ? 3 : 2,
      ]);
    }
  }
  return items;
}

const analogyPairs: [string, string, string, string, string, string, 1 | 2 | 3][] = [
  ['doctor : diagnose', 'chef : cook', 'pilot : fly', 'judge : law', 'teacher : chalk', 'Professional and core task.', 1],
  ['thermometer : temperature', 'barometer : pressure', 'scale : music', 'ruler : line', 'clock : hour', 'Instrument and what it measures.', 2],
  ['caterpillar : butterfly', 'tadpole : frog', 'seed : tree', 'egg : bird', 'puppy : dog', 'Immature and adult form.', 2],
];

const tools = ['hammer', 'brush', 'lens', 'needle', 'chisel', 'awl', 'saw', 'file'];
const toolVerbs = ['strike', 'paint', 'magnify', 'sew', 'carve', 'pierce', 'cut', 'smooth'];

function generatedAnalogies(): TextItem[] {
  const items: TextItem[] = [...analogyPairs];
  for (let i = 0; i < tools.length; i++) {
    for (let j = 0; j < tools.length; j++) {
      if (i === j) continue;
      const stem = `${tools[i]} : ${toolVerbs[i]}`;
      const correct = `${tools[j]} : ${toolVerbs[j]}`;
      const diff: 1 | 2 | 3 = j % 3 === 0 ? 3 : i % 3 === 0 ? 1 : 2;
      items.push([stem, correct, `${tools[i]} : ${tools[j]}`, `${toolVerbs[i]} : ${toolVerbs[j]}`, 'pencil : paper', 'Tool and its characteristic action.', diff]);
      if (items.length >= 180) return items;
    }
  }
  return items;
}

const ltr = (qs: Question[]): Question[] => qs.map((q) => ({ ...q, dir: 'ltr' as const }));

export const englishExpandedQuestions: Question[] = ltr([
  ...buildTextBank('english', 'Vocabulary', 'en-exp-syn', SYN, VOCAB),
  ...buildTextBank('english', 'Sentence completion', 'en-exp-comp', COMP, generatedCompletions()),
  ...buildTextBank('english', 'Restatement', 'en-exp-rest', REST, generatedRestatements()),
  ...buildTextBank('english', 'Analogies', 'en-exp-ana', ANA, generatedAnalogies()),
]);