import type { Question } from '../models/question';
import { buildTextBank, type TextItem } from '../utils/questionBuilder';

const NAMES = [
  'דני', 'רון', 'מיכל', 'נועה', 'טל', 'הדס', 'אבי', 'יוסי', 'שירה', 'עומר', 'ליאור', 'מאיה',
  'אלון', 'יעל', 'גיל', 'ניר', 'דנה', 'אריאל', 'רונית', 'איתן', 'שקד', 'מור', 'אופיר', 'תמר',
];

const PROFESSIONS = [
  ['שוטרים', 'שוטר', 'מ'],
  ['רופאים', 'רופא', 'מ'],
  ['מורים', 'מורה', 'ה'],
  ['מהנדסים', 'מהנדס', 'מ'],
  ['עורכי דין', 'עורך דין', 'מ'],
  ['חוקרים', 'חוקר', 'מ'],
  ['פיזיקאים', 'פיזיקאי', 'מ'],
  ['סטודנטים', 'סטודנט', 'מ'],
] as const;

const COURSES = [
  'קורס בטיחות', 'קורס מקצועי', 'הכשרה מתקדמת', 'סמינר חובה', 'קורס מנהיגות',
  'קורס מחשבים', 'קורס שפות', 'קורס נהיגה', 'קורס עזרה ראשונה', 'קורס תקשורת',
];

function syllogismItems(): TextItem[] {
  const items: TextItem[] = [];
  for (let pi = 0; pi < PROFESSIONS.length; pi++) {
    const [plural, singular, gender] = PROFESSIONS[pi];
    const course = COURSES[pi % COURSES.length];
    for (let ni = 0; ni < NAMES.length; ni++) {
      const name = NAMES[ni];
      const prompt =
        `כל ה${plural} עברו ${course}. ${name} ${singular}${gender === 'ה' ? 'ה' : ''}.\nמה בהכרח נכון?`;
      items.push([
        prompt,
        `${name} עבר${gender === 'ה' ? 'ה' : ''} ${course}`,
        `כל מי שעבר ${course} הוא ${singular}`,
        `${name} מפקד`,
        `${name} לא עבר ${course}`,
        `כלל + מקרה פרטי ⇒ מסקנה ישירה. ההיפוך אינו נובע בהכרח.`,
        1,
      ]);
    }
  }
  for (let n = 4; n <= 12; n++) {
    const hands = (n * (n - 1)) / 2;
    const wrong1 = n * (n - 1);
    const wrong2 = n ** 2;
    items.push([
      `בקבוצה של ${n} אנשים. כל אחד לוחץ יד לכל אחר פעם אחת.\nכמה לחיצות ידיים יהיו?`,
      String(hands),
      String(wrong1),
      String(wrong2),
      String(n),
      `${n}×${n - 1}/2 = ${hands}. כל לחיצה נספרת פעם אחת.`,
      n <= 6 ? 1 : n <= 8 ? 2 : 3,
    ]);
  }
  for (let i = 0; i < NAMES.length - 3; i++) {
    const a = NAMES[i];
    const b = NAMES[i + 1];
    const c = NAMES[i + 2];
    const d = NAMES[i + 3];
    const prompt = `${a} גבוה מ${b}. ${b} גבוה מ${c}. ${c} גבוה מ${d}.\nמי הנמוך ביותר?`;
    items.push([prompt, d, c, b, a, `הסדר: ${a} > ${b} > ${c} > ${d}.`, 1]);
  }
  for (let i = 0; i < NAMES.length - 3; i++) {
    const b = NAMES[i + 1];
    const arrive = `נועה הגיעה לפני ${b}. טל הגיעה אחרי ${b}. הדס הגיעה לפני נועה.\nמי הגיעה שנייה?`;
    items.push([arrive, 'נועה', 'הדס', b, 'טל', `הסדר: הדס, נועה, ${b}, טל.`, 2]);
    const a = NAMES[i];
    const mod = `${a} גדול מ-${b}. ג קטן מ-${b}. ד גדול מ-${a}.\nמה בהכרח נכון?`;
    items.push([mod, 'ד גדול מ-ג', 'ג גדול מ-א', 'ב גדול מ-ד', 'א הגדול ביותר', `הסדר: ד > ${a} > ${b} > ג.`, 2]);
  }
  for (let t = 60; t <= 95; t += 5) {
    items.push([
      `אם הטמפרטורה עולה מעל ${t} מעלות – מופעל המאוורר. המאוורר כבוי.\nמה בהכרח נכון?`,
      `הטמפרטורה אינה מעל ${t} מעלות`,
      `הטמפרטורה מעל ${t} מעלות`,
      'המאוורר תקול',
      'לא ניתן לדעת',
      'אם המאוורר היה מופעל – הייתה עולה מעל הסף.',
      t >= 85 ? 3 : 2,
    ]);
  }
  for (let i = 0; i < NAMES.length; i++) {
    for (let j = i + 2; j < NAMES.length; j++) {
      const x = NAMES[i];
      const y = NAMES[j];
      items.push([
        `אם ${x} הגיע לפני ${y} – נפתח המבחן. המבחן לא נפתח.\nמה בהכרח נכון?`,
        `${x} לא הגיע לפני ${y}`,
        `${x} הגיע לפני ${y}`,
        `המבחן כבר נסגר`,
        `לא ניתן לדעת מי הגיע`,
        'תנאי שלילי: אם ההתחלה לא קרתה – התנאי לא התקיים.',
        2,
      ]);
    }
  }
  for (let a = 3; a <= 25; a++) {
    for (let b = 2; b < a; b++) {
      items.push([
        `כל מספר הגדול מ-${a} קטן מ-${a + 15}. המספר ${a + b} עומד בתנאי.\nמה בהכרח נכון?`,
        `${a + b} קטן מ-${a + 15}`,
        `${a + b} קטן מ-${a}`,
        `${a + b} אינו קטן מ-${a + 15}`,
        'אין מספר שעומד בתנאי',
        `מ-${a + b} < ${a + 15} נובע ישירות מהכלל.`,
        b <= 5 ? 2 : 3,
      ]);
      if (items.length > 400) return items;
    }
  }
  return items;
}

function negationItems(): TextItem[] {
  const subjects = [
    ['כל העובדים הגיעו', 'לפחות עובד אחד לא הגיע', 'אף עובד לא הגיע', 'כל העובדים לא הגיעו', 'רוב העובדים הגיעו'],
    ['יש תלמיד שעבר את המבחן', 'אף תלמיד לא עבר את המבחן', 'יש תלמיד שנכשל', 'כל התלמידים עברו', 'רוב התלמידים נכשלו'],
    ['דני גם חכם וגם חרוץ', 'דני אינו חכם או אינו חרוץ (או שניהם)', 'דני גם לא חכם וגם לא חרוץ', 'דני חכם אבל לא חרוץ', 'דני חרוץ אבל לא חכם'],
    ['תמיד אני מגיע בזמן', 'לפעמים אני לא מגיע בזמן', 'אף פעם אני לא מגיע בזמן', 'תמיד אני מאחר', 'לפעמים אני מגיע בזמן'],
  ] as const;
  const items: TextItem[] = [];
  for (const [stem, correct, d1, d2, d3] of subjects) {
    for (const name of NAMES.slice(0, 12)) {
      const personal = stem.replace('דני', name);
      const cor = correct.replace('דני', name);
      items.push([
        `מהי השלילה של: "${personal}"?`,
        cor,
        d1.replace('דני', name),
        d2.replace('דני', name),
        d3.replace('דני', name),
        'שלילה לוגית מדויקת לפי חוקי הכמות והקישור.',
        stem.includes('וגם') ? 3 : stem.includes('תמיד') ? 2 : 2,
      ]);
    }
  }
  for (let i = 0; i < 40; i++) {
    const n = 10 + (i % 15);
    const stem = `לא נכון שאף אחד מ-${n} המועמדים לא עבר`;
    items.push([
      `מה המשמעות של: "${stem}"?`,
      'לפחות מועמד אחד עבר',
      'אף מועמד לא עבר',
      'כולם עברו',
      'לא ידוע',
      'שלילה כפולה: מישהו עבר את המבחן.',
      3,
    ]);
  }
  return items;
}

function hardInferenceItems(): TextItem[] {
  const items: TextItem[] = [];
  const cities = ['חולון', 'רמת גן', 'בת ים', 'גבעתיים', 'הרצליה', 'רעננה', 'כפר סבא', 'נתניה'];
  const workplaces = ['תל אביב', 'ראשון לציון', 'פתח תקווה', 'חיפה', 'ירושלים', 'באר שבע'];
  for (let ci = 0; ci < cities.length; ci++) {
    for (let wi = 0; wi < workplaces.length; wi++) {
      const city = cities[ci];
      const work = workplaces[wi];
      const name = NAMES[(ci + wi) % NAMES.length];
      items.push([
        `כל מי שגר ב${city} עובד ב${work}. ${name} עובד ב${work}.\nמה בהכרח נכון?`,
        'אף אחת מהתשובות אינה נובעת בהכרח',
        `${name} גר ב${city}`,
        `כל מי שגר ב${city} עובד ב${workplaces[(wi + 1) % workplaces.length]}`,
        `${name} לא עובד ב${work}`,
        'מי שעובד ביעד לא בהכרח גר במקור – אין היפוך הכרחי.',
        3,
      ]);
    }
  }
  for (let p = 12; p <= 60; p += 2) {
    items.push([
      `אם המחיר יורד מתחת ל-${p} שקלים – המלאי מתרוקן תוך יום. המלאי לא התרוקן תוך יום.\nמה בהכרח נכון?`,
      `המחיר לא ירד מתחת ל-${p} שקלים`,
      `המחיר ירד מתחת ל-${p} שקלים`,
      'המלאי תמיד מלא',
      'לא ניתן לדעת מה המחיר',
      'היפוך תנאי: לא התרוקן ⇒ המחיר לא ירד מתחת לסף.',
      3,
    ]);
  }
  return items;
}

export const logicExpandedQuestions: Question[] = [
  ...buildTextBank('logic', 'היסק לוגי', 'lg-exp-syl', (s) => s, syllogismItems()),
  ...buildTextBank('logic', 'שלילות', 'lg-exp-neg', (s) => s, negationItems()),
  ...buildTextBank('logic', 'היסק לוגי', 'lg-exp-hard', (s) => s, hardInferenceItems()),
];