import type { VercelRequest, VercelResponse } from "@vercel/node";

import { sql } from "../../server/db.js";
import {
  PLAN_RANK,
  activePlanForExam,
  normalizePlanId,
  type DbEntitlement,
  type PlanId,
} from "../../server/entitlements.js";
import {
  methodNotAllowed,
  requireDb,
  requireSession,
  sendJson,
} from "../../server/http.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    methodNotAllowed(res, ["GET"]);
    return;
  }
  if (!requireDb(res)) return;

  const session = await requireSession(req);
  if (!session) {
    sendJson(res, 200, {
      user: null,
      entitlements: [],
      adsAllowed: false,
      energy: null,
      org: null,
    });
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
    select o.id, o.name, o.seat_limit as "seatLimit", o.valid_until as "validUntil",
           o.invite_code as "inviteCode"
    from public.org_members m
    join public.organizations o on o.id = m.org_id
    where m.user_id = ${session.sub}
      and o.valid_until > now()
    order by o.valid_until desc
    limit 1
  `;
  const org = (orgRows[0] as
    | {
        id: string;
        name: string;
        seatLimit: number;
        validUntil: string;
        inviteCode: string;
      }
    | undefined) ?? null;

  if (org && PLAN_RANK.org > PLAN_RANK[plan]) {
    plan = "org";
  }

  const energyRows = await db`
    select balance, full_sim_trial_used as "fullSimTrialUsed"
    from public.energy_balances
    where user_id = ${session.sub}
    limit 1
  `;
  const energyRow = energyRows[0] as
    | { balance: number; fullSimTrialUsed: boolean }
    | undefined;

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
    energy: energyRow
      ? {
          balance: energyRow.balance,
          fullSimTrialUsed: energyRow.fullSimTrialUsed,
        }
      : null,
    org,
    entitlements,
  });
}
