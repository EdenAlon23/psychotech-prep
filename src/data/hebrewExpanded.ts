import type { Question } from '../models/question';
import { buildTextBank, type TextItem } from '../utils/questionBuilder';

const hardSynonyms: TextItem[] = [
  ['פרדוקס', 'סתירה לכאורה', 'הוכחה', 'משל', 'דוגמה', 'תיאור של דבר שמציג סתירה גלויה.', 3],
  ['אמביולנטי', 'דו-משמעי', 'ברור', 'חד', 'מוחלט', 'מצב שבו יש שני משמעויות אפשריות.', 3],
  ['אפקטיבי', 'משפיע', 'אפקטי', 'רגשי', 'אסתטי', 'הגורם לתוצאה (בניגוד לאפקטי = מרשים).', 3],
  ['אנכרוניזם', 'שיוך שגוי בזמן', 'ארכאיזם', 'המטעה', 'אוטופיה', 'דבר שלא שייך לתקופה שבה מופיע.', 3],
  ['אופורטוניסטי', 'מנצל הזדמנויות לרעה', 'אופטימי', 'אמיתי', 'ריאליסטי', 'מי שמתאים את עצמו לצרכים אישיים.', 3],
];

const hardCompletion: TextItem[] = [
  ['למרות שהניסוי נכשל שלוש פעמים, החוקרת ___ בגישתה והמשיכה לבדוק השערות חדשות.', 'התמידה', 'ויתרה', 'התפזרה', 'התנצלה', '"למרות" מחייב התמשכות לאורך זמן.', 3],
  ['המאמר נכתב בשפה ___: כל טענה מגובה במקורות ובניגוד לדעות רווחות.', 'מבוססת', 'רגשית', 'שטחית', 'מלודית', 'מקורות + ניגוד לשטחי ⇒ מבוסס.', 3],
  ['הדיון הפך ___ משום שכל צד הציג רק את הנקודות התומכות בו.', 'חד-צדדי', 'מאוזן', 'ברור', 'קצר', 'רק נקודות תומכות ⇒ חוסר איזון.', 3],
];

const roots = ['ש.ר.ש', 'ב.נ.ה', 'ק.ש.ר', 'ח.ש.ב', 'ל.מ.ד', 'כ.ת.ב', 'נ.ט.ה', 'א.מ.ן'];
const meanings = ['יסוד', 'בנייה', 'קשר', 'חשיבה', 'למידה', 'כתיבה', 'נטייה', 'אמנות'];

function rootItems(): TextItem[] {
  const items: TextItem[] = [];
  for (let i = 0; i < roots.length; i++) {
    for (let j = 0; j < roots.length; j++) {
      if (i === j) continue;
      items.push([
        `איזה שורש קשור למשמעות "${meanings[i]}"?`,
        roots[i],
        roots[j],
        roots[(i + 2) % roots.length],
        roots[(j + 2) % roots.length],
        `שורש ${roots[i]} מופיע במילים כמו ${meanings[i]}יות רבות.`,
        3,
      ]);
      if (items.length >= 80) return items;
    }
  }
  return items;
}

export const hebrewExpandedQuestions: Question[] = [
  ...buildTextBank('hebrew', 'מילים נרדפות', 'he-exp-syn', (w) => `מה פירוש המילה "${w}"?`, hardSynonyms),
  ...buildTextBank('hebrew', 'השלמת משפטים', 'he-exp-com', (s) => `השלם את המשפט:\n${s}`, hardCompletion),
  ...buildTextBank('hebrew', 'דקדוק ולשון', 'he-exp-gr', (s) => s, rootItems()),
];