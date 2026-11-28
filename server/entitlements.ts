export type PlanId = "free" | "pass";

export interface DbEntitlement {
  plan: PlanId;
  examId: string | null;
  validUntil: string;
  licenseKey: string | null;
}

export function activePlanForExam(
  rows: DbEntitlement[],
  examId: string | undefined,
  now = Date.now(),
): PlanId {
  for (const row of rows) {
    if (row.plan !== "pass") continue;
    if (Date.parse(row.validUntil) < now) continue;
    if (row.examId && examId && row.examId !== examId) continue;
    return "pass";
  }
  return "free";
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
    [/\bdapar\b|tzav|צו\s*ראשון/, "dapar"],
  ];
  for (const [re, id] of rules) {
    if (re.test(text)) return id;
  }
  return undefined;
}
