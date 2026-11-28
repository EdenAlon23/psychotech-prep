import type { VercelRequest, VercelResponse } from "@vercel/node";

import { sql } from "../../server/db";
import {
  PLAN_RANK,
  activePlanForExam,
  normalizePlanId,
  type DbEntitlement,
  type PlanId,
} from "../../server/entitlements";
import {
  methodNotAllowed,
  requireDb,
  requireSession,
  sendJson,
} from "../../server/http";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    methodNotAllowed(res, ["GET"]);
    return;
  }
  if (!requireDb(res)) return;

  const session = await requireSession(req);
  if (!session) {
    sendJson(res, 200, { user: null, entitlements: [], adsAllowed: false });
    return;
  }

  const examId =
    typeof req.query.examId === "string" ? req.query.examId : undefined;

  const db = sql();
  const rows = await db`
    select plan, exam_id as "examId", valid_until as "validUntil", license_key as "licenseKey"
    from public.entitlements
    where user_id = ${session.sub}
      and valid_until > now()
    order by valid_until desc
  `;

  const entitlements = rows as DbEntitlement[];
  let plan = activePlanForExam(entitlements, examId);

  const orgRows = await db`
    select o.id, o.valid_until as "validUntil"
    from public.org_members m
    join public.organizations o on o.id = m.org_id
    where m.user_id = ${session.sub}
      and o.valid_until > now()
    limit 1
  `;
  if (orgRows.length > 0 && PLAN_RANK.org > PLAN_RANK[plan]) {
    plan = "org";
  }

  const normalized: PlanId = normalizePlanId(plan);
  const adsAllowed = normalized === "free";

  sendJson(res, 200, {
    user: {
      id: session.sub,
      email: session.email,
      displayName: session.displayName,
    },
    plan: normalized,
    adsAllowed,
    entitlements,
  });
}
