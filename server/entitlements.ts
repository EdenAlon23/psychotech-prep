export type PlanId = "free" | "plus" | "pro" | "org";

export interface DbEntitlement {
  plan: PlanId | "pass";
  examId: string | null;
  validUntil: string;
  licenseKey: string | null;
}

export const PLAN_RANK: Record<PlanId, number> = {
  free: 0,
  plus: 1,
  pro: 2,
  org: 3,
};

export function normalizePlanId(raw: string | null | undefined): PlanId {
  if (raw === "pass" || raw === "plus") return "plus";
  if (raw === "pro" || raw === "org" || raw === "free") return raw;
  return "free";
}

export function activePlanForExam(
  rows: DbEntitlement[],
  examId: string | undefined,
  now = Date.now(),
): PlanId {
  let best: PlanId = "free";
  for (const row of rows) {
    if (Date.parse(row.validUntil) < now) continue;
    const plan = normalizePlanId(row.plan);
    if (plan === "free") continue;
    if (plan === "plus" && row.examId && examId && row.examId !== examId) continue;
    if (PLAN_RANK[plan] > PLAN_RANK[best]) best = plan;
  }
  return best;
}

export type ParsedProduct = {
  plan: PlanId | "energy";
  examId?: string;
  energy?: number;
  seats?: number;
};

/** Map Lemon Squeezy product / variant names to plan + metadata. */
export function planFromProductName(
  productName?: string | null,
  variantName?: string | null,
): ParsedProduct {
  const text = `${productName ?? ""} ${variantName ?? ""}`.toLowerCase();
  if (/\borg\b|\bteam\b|ארגון|מוסד/.test(text)) {
    const seatsMatch = text.match(/\b(10|25|50)\b/);
    return { plan: "org", seats: seatsMatch ? Number(seatsMatch[1]) : 10 };
  }
  if (/\benergy\b|אנרגיה|חיים/.test(text)) {
    if (/\b100\b|\blarge\b|גדול/.test(text)) return { plan: "energy", energy: 100 };
    if (/\b40\b|\bmedium\b|בינוני/.test(text)) return { plan: "energy", energy: 40 };
    return { plan: "energy", energy: 15 };
  }
  if (/\bpro\b|\bbundle\b|כל המבחנים|all.?exams/.test(text)) {
    return { plan: "pro" };
  }
  return { plan: "plus", examId: examFromProductName(productName, variantName) };
}

/** Map Lemon Squeezy product / variant names to exam ids (mirrors client). */
export function examFromProductName(
  productName?: string | null,
  variantName?: string | null,
): string | undefined {
  const text = `${productName ?? ""} ${variantName ?? ""}`.toLowerCase();
  const rules: Array<[RegExp, string]> = [
    [/\bsat\b/, "sat"],
    [/\bgmat\b/, "gmat"],
    [/\bpsychometric\b|פסיכומטרי/, "psychometric"],
    [/\bpsychotech\b|פסיכוטכני/, "psychotech"],
    [/\bpolice\b|משטרה/, "police"],
    [/\bdapar\b|tzav|צו\s*ראשון/, "tzav"],
  ];
  for (const [re, id] of rules) {
    if (re.test(text)) return id;
  }
  return undefined;
}
