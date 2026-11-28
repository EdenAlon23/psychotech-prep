import type { VercelRequest, VercelResponse } from "@vercel/node";

import { sql } from "../../server/db";
import {
  activePlanForExam,
  type DbEntitlement,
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
    sendJson(res, 200, { user: null, entitlements: [] });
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
  const plan = activePlanForExam(entitlements, examId);

  sendJson(res, 200, {
    user: {
      id: session.sub,
      email: session.email,
      displayName: session.displayName,
    },
    plan,
    entitlements,
  });
}
