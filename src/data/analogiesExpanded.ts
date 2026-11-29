import type { Question } from '../models/question';
import { buildTextBank, type TextItem } from '../utils/questionBuilder';

const prompt = (stem: string) => `מצא את הזוג שהיחס בין מילותיו דומה ביותר ליחס שבין: ${stem}`;

type WordPair = readonly [string, string];

function pairLabel([a, b]: WordPair): string {
  return `${a} : ${b}`;
}

function distractorsFrom(pool: WordPair[], correct: string, stem: string): [string, string, string] {
  const labels: string[] = [];
  for (const p of pool) {
    const label = pairLabel(p);
    if (label === correct || label === stem) continue;
    labels.push(label);
    if (labels.length === 3) break;
  }
  let i = 0;
  while (labels.length < 3) {
    labels.push(pairLabel(pool[i % pool.length]));
    i++;
  }
  return [labels[0], labels[1], labels[2]];
}

function combinatorial(
  stems: WordPair[],
  answers: WordPair[],
  distractorPool: WordPair[],
  explanation: string,
  difficulty: 1 | 2 | 3,
  cap: number,
): TextItem[] {
  const items: TextItem[] = [];
  const seen = new Set<string>();
  outer: for (const s of stems) {
    for (const a of answers) {
      const stem = pairLabel(s);
      const correct = pairLabel(a);
      if (stem === correct) continue;
      const key = `${stem}|${correct}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const [d1, d2, d3] = distractorsFrom(distractorPool, correct, stem);
      items.push([stem, correct, d1, d2, d3, explanation, difficulty]);
      if (items.length >= cap) break outer;
    }
  }
  return items;
}

const OPPOSITION_EASY: WordPair[] = [
  ['חם', 'קר'], ['יום', 'לילה'], ['שמח', 'עצוב'], ['פתוח', 'סגור'], ['ריק', 'מלא'],
  ['תחילה', 'סוף'], ['צפון', 'דרום'], ['קיצה', 'חורף'], ['שמאל', 'ימין'], ['למעלה', 'למטה'],
  ['זכר', 'נקבה'], ['עיר', 'כפר'], ['תום', 'ערב'], ['בוקר', 'ערב'], ['חול', 'שבת'],
];

const OPPOSITION_MED: WordPair[] = [
  ['פזרן', 'קמצן'], ['עקשן', 'גמיש'], ['פטפטן', 'שתקן'], ['נדיב', 'אנוכי'], ['זהיר', 'רשלן'],
  ['לקרב', 'להרחיק'], ['להאיץ', 'להאט'], ['להגביר', 'להחליש'], ['לשמור', 'לפזר'], ['לצמוח', 'לדעוך'],
  ['שפע', 'מחסור'], ['עודף', 'גירעון'], ['ביטחון', 'פחד'], ['הצלחה', 'כישלון'], ['מנצח', 'מפסיד'],
];

const OPPOSITION_HARD: WordPair[] = [
  ['אופטימיות', 'פסימיות'], ['קונצנזוס', 'מחלוקת'], ['התמדה', 'יוותרות'], ['מורכבות', 'פישוט'],
  ['שקט', 'מהומה'], ['יציבות', 'חוסר ודאות'], ['חריפות', 'עמעום'], ['הכללה', 'התמקדות'], ['סובלנות', 'דחייה'],
  ['תיאוריה', 'יישום'], ['אבסטרקטי', 'קונקרטי'], ['אובייקטיבי', 'סובייקטיבי'], ['אינדוקציה', 'דדוקציה'],
  ['מוניזם', 'דואליזם'], ['סטטי', 'דינמי'], ['אחיד', 'מגוון'], ['שמרני', 'מהפכני'], ['מקומי', 'גלובלי'],
  ['זמני', 'נצחי'], ['יחסי', 'מוחלט'], ['פנימי', 'חיצוני'], ['ראשוני', 'משני'], ['ישיר', 'עקיף'],
];

const SYNONYM: WordPair[] = [
  ['אומץ', 'גבורה'], ['חוכמה', 'תבונה'], ['שמחה', 'עליזות'], ['יגון', 'עצב'], ['מהיר', 'זריז'],
  ['שקט', 'שתיקה'], ['ענק', 'עצום'], ['קטן', 'זעיר'], ['יפה', 'נאה'], ['מכוער', 'מגעיל'],
  ['להתחיל', 'לפתוח'], ['לסיים', 'לחתום'], ['להזכיר', 'לציין'], ['להסתיר', 'לכסות'], ['לראות', 'להביט'],
];

const PART_WHOLE: WordPair[] = [
  ['גלגל', 'מכונית'], ['פרק', 'ספר'], ['עלה', 'עץ'], ['מילה', 'משפט'], ['תו', 'מנגינה'],
  ['חייל', 'פלוגה'], ['שחקן', 'קבוצה'], ['ספורטאי', 'נבחרת'], ['מפתח', 'מקלדת'], ['מסמר', 'בניין'],
  ['פרח', 'זר'], ['אבן', 'שביל'], ['חדר', 'בניין'], ['שנה', 'עשור'], ['יום', 'שבוע'],
];

const TOOL_ACTION: WordPair[] = [
  ['מספריים', 'לגזור'], ['מחט', 'לתפור'], ['מגרר', 'לגרור'], ['פטיש', 'להכות'], ['מברג', 'להדק'],
  ['מילון', 'לחפש'], ['מחשבון', 'לחשב'], ['שעון', 'למדוד זמן'], ['מצפן', 'לנווט'], ['מצלמה', 'לצלם'],
];

const PRO_ACTION: WordPair[] = [
  ['נגר', 'מסור'], ['צייר', 'מכחול'], ['ספר', 'מסרק'], ['רופא', 'סטטוסקופ'], ['שף', 'סכין'],
  ['מתכנת', 'מקלדת'], ['מורה', 'לוח'], ['שוטר', 'אזיקים'], ['חקלאי', 'חרב'], ['אופה', 'תנור'],
];

const CAUSE_EFFECT: WordPair[] = [
  ['גשם', 'רטיבות'], ['אש', 'עשן'], ['אימון', 'כושר'], ['לימוד', 'ידע'], ['חיסון', 'חסינות'],
  ['רשלנות', 'תאונה'], ['השקיה', 'צמיחה'], ['הזנחה', 'דליפה'], ['מאמץ', 'התקדמות'], ['חום', 'התרחבות'],
];

const DEGREE: WordPair[] = [
  ['טפטוף', 'מבול'], ['רוח', 'סערה'], ['חמים', 'רותח'], ['גבעה', 'הר'], ['נחל', 'נהר'],
  ['חיוך', 'צחוק'], ['לחישה', 'צעקה'], ['טיפה', 'אגם'], ['ניצוץ', 'להבה'], ['מקטע', 'אסף'],
];

const TYPE_INSTANCE: WordPair[] = [
  ['פרי', 'תפוח'], ['רהיט', 'כיסא'], ['כלי נגינה', 'כינור'], ['ציפור', 'נשר'], ['יונק', 'חתול'],
  ['עוף', 'יונה'], ['דג', 'סלמון'], ['פרח', 'ורד'], ['חיה', 'אריה'], ['כלי כתיבה', 'עיפרון'],
];

const PLACE_ACTION: WordPair[] = [
  ['ספרייה', 'קריאה'], ['מגרש', 'משחק'], ['בית משפט', 'שפיטה'], ['בית חולים', 'ריפוי'], ['מעבדה', 'ניסוי'],
  ['מטבח', 'בישול'], ['אולפן', 'הקלטה'], ['כיתת אמן', 'ציור'], ['חנות', 'קנייה'], ['גן חיות', 'תצפית'],
];

const MATERIAL_PRODUCT: WordPair[] = [
  ['ענבים', 'יין'], ['חלב', 'גבינה'], ['חול', 'זכוכית'], ['עץ', 'נייר'], ['ברזל', 'פלדה'],
  ['כותנה', 'בד'], ['שעורה', 'בירה'], ['שמן', 'סבון'], ['חיטה', 'לחם'], ['סוכר', 'סוכריה'],
];

const EXTRA_HARD: TextItem[] = [
  ['שאלון : סקר', 'מפתח : דלת', 'ספר : ספרייה', 'רופא : מטפל', 'מפה : קיר', 'כלי לאיסוף מידע מול מה שנפתח באמצעותו.', 3],
  ['פרדוקס : סתירה', 'אוקסימורון : ניגוד', 'מטפורה : השוואה', 'סרקזם : עקיפות', 'אירוניה : היפך', 'מושג מופשט והתופעה שמתאר.', 3],
  ['השערה : ניסוי', 'טיוטה : סופי', 'שרטוט : בניין', 'תכנון : ביצוע', 'חזון : מציאות', 'שלב מקדים מול שלב מאמת או מממש.', 3],
  ['קצרות : סיכום', 'הקדמה : סיום', 'טיעון : מסקנה', 'בעיה : פתרון', 'שאלה : תשובה', 'כיוון הלוגי מקדים למסיים.', 3],
  ['דימוי : מציאות', 'מודל : מערכת', 'מפה : שטח', 'צילום : אירוע', 'סמל : רעיון', 'ייצוג מול הנציג.', 3],
  ['מחסור : יוקרה', 'נדירות : ערך', 'עודף : זולות', 'ביקוש : מחיר', 'שפע : נדיבות', 'מצב כמותי והשפעתו על תכונה.', 3],
  ['ספקנות : אימות', 'ביקורת : שיפור', 'פיקוח : איכות', 'בחינה : ציון', 'בדיקה : אישור', 'ספק או ביקורת מול וידוא.', 3],
  ['אדישות : מעורבות', 'הסתייגות : תמיכה', 'הסתרה : גילוי', 'הססנות : החלטה', 'התנגדות : שיתוף', 'יחס רגשי מול יחס הפוך.', 3],
];

const blocks: { subtype: string; items: TextItem[] }[] = [
  { subtype: 'ניגוד', items: [...combinatorial(OPPOSITION_EASY, OPPOSITION_EASY, OPPOSITION_MED, 'ניגודים (הפכים).', 1, 130)] },
  { subtype: 'ניגוד', items: [...combinatorial(OPPOSITION_MED, OPPOSITION_MED, OPPOSITION_EASY, 'ניגודים או פעולות הפוכות.', 2, 130)] },
  { subtype: 'ניגוד', items: [...combinatorial(OPPOSITION_HARD, OPPOSITION_HARD, OPPOSITION_MED, 'ניגודים מופשטים או מורכבים.', 3, 220)] },
  { subtype: 'נרדפות', items: [...combinatorial(SYNONYM, SYNONYM, OPPOSITION_EASY, 'מילים או פעלים בעלי משמעות קרובה.', 1, 120)] },
  { subtype: 'חלק-שלם', items: [...combinatorial(PART_WHOLE, PART_WHOLE, TOOL_ACTION, 'רכיב בתוך שלם.', 1, 120)] },
  { subtype: 'חלק-שלם', items: [...combinatorial(PART_WHOLE, PART_WHOLE, TYPE_INSTANCE, 'יחידה בתוך מבנה גדול יותר.', 2, 120)] },
  { subtype: 'כלי-פעולה', items: [...combinatorial(TOOL_ACTION, TOOL_ACTION, PRO_ACTION, 'כלי והפעולה שהוא משמש לה.', 1, 120)] },
  { subtype: 'בעל מקצוע-כלי', items: [...combinatorial(PRO_ACTION, PRO_ACTION, TOOL_ACTION, 'בעל מקצוע והכלי המרכזי שלו.', 1, 120)] },
  { subtype: 'סיבה-תוצאה', items: [...combinatorial(CAUSE_EFFECT, CAUSE_EFFECT, DEGREE, 'גורם והתוצאה הישירה שלו.', 1, 120)] },
  { subtype: 'סיבה-תוצאה', items: [...combinatorial(CAUSE_EFFECT, CAUSE_EFFECT, MATERIAL_PRODUCT, 'קשר סיבתי מורכב יותר.', 2, 120)] },
  { subtype: 'דרגה ועוצמה', items: [...combinatorial(DEGREE, DEGREE, CAUSE_EFFECT, 'אותה תופעה בעוצמות שונות.', 2, 120)] },
  { subtype: 'סוג-פרט', items: [...combinatorial(TYPE_INSTANCE, TYPE_INSTANCE, PART_WHOLE, 'קטגוריה ופרט ששייך אליה.', 1, 120)] },
  { subtype: 'מקום-פעולה', items: [...combinatorial(PLACE_ACTION, PLACE_ACTION, MATERIAL_PRODUCT, 'מקום והפעולה שמתבצעת בו.', 1, 120)] },
  { subtype: 'חומר-מוצר', items: [...combinatorial(MATERIAL_PRODUCT, MATERIAL_PRODUCT, PLACE_ACTION, 'חומר גלם ומוצר שמופק ממנו.', 2, 120)] },
];

export const analogiesExpandedQuestions: Question[] = [
  ...blocks.flatMap(({ subtype, items }, bi) => buildTextBank('analogies', subtype, `an-exp-${bi}`, prompt, items)),
  ...buildTextBank('analogies', 'תכונה אופיינית', 'an-exp-extra', prompt, EXTRA_HARD),
];